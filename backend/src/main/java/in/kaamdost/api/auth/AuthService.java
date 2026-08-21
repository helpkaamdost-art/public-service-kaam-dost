package in.kaamdost.api.auth;

import in.kaamdost.api.common.exception.BadRequestException;
import in.kaamdost.api.common.exception.ConflictException;
import in.kaamdost.api.config.AppProperties;
import in.kaamdost.api.security.AuthenticatedUser;
import in.kaamdost.api.security.JwtService;
import in.kaamdost.api.security.RefreshToken;
import in.kaamdost.api.security.RefreshTokenRepository;
import in.kaamdost.api.security.TokenHasher;
import in.kaamdost.api.user.Role;
import in.kaamdost.api.user.User;
import in.kaamdost.api.user.UserRepository;
import in.kaamdost.api.user.UserStatus;
import java.time.Clock;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Registration, login, refresh-token rotation and logout.
 */
@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final AppProperties properties;
    private final Clock clock;

    public AuthService(UserRepository userRepository,
                       RefreshTokenRepository refreshTokenRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       AppProperties properties) {
        this(userRepository, refreshTokenRepository, passwordEncoder, authenticationManager,
                jwtService, properties, Clock.systemUTC());
    }

    AuthService(UserRepository userRepository,
                RefreshTokenRepository refreshTokenRepository,
                PasswordEncoder passwordEncoder,
                AuthenticationManager authenticationManager,
                JwtService jwtService,
                AppProperties properties,
                Clock clock) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.properties = properties;
        this.clock = clock;
    }

    // -------------------------------------------------------------------------
    // Registration
    // -------------------------------------------------------------------------

    @Transactional
    public AuthDtos.TokenPair register(AuthDtos.RegisterRequest request,
                                       String userAgent, String ipAddress) {

        // ADMIN is never self-assignable. Without this check, the role field on
        // a public endpoint is a complete privilege-escalation hole — and it is
        // exactly the kind of thing that looks harmless in a DTO review.
        Role role = request.role() == null ? Role.USER : request.role();
        if (role == Role.ADMIN) {
            throw new BadRequestException("INVALID_ROLE", "Role must be USER or PROVIDER");
        }

        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            // Registration cannot hide enumeration the way login can: the
            // client has to be told the address is taken. Mitigation belongs at
            // the rate-limit layer, not here.
            throw new ConflictException("EMAIL_TAKEN", "An account with that email already exists");
        }

        User user = User.register(
                request.email(),
                passwordEncoder.encode(request.password()),
                request.fullName().trim(),
                role);

        User saved = userRepository.save(user);
        log.info("Registered user id={} role={}", saved.getId(), role);

        return issueTokens(saved, userAgent, ipAddress);
    }

    // -------------------------------------------------------------------------
    // Login
    // -------------------------------------------------------------------------

    @Transactional
    public AuthDtos.TokenPair login(AuthDtos.LoginRequest request,
                                    String userAgent, String ipAddress) {
        AuthenticatedUser principal;
        try {
            var authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.email(), request.password()));
            principal = (AuthenticatedUser) authentication.getPrincipal();

        } catch (LockedException | DisabledException e) {
            // Distinguished from bad credentials on purpose: someone whose own
            // account is suspended needs to know that, and they have already
            // proven the password.
            throw new BadRequestException("ACCOUNT_INACTIVE",
                    "This account is suspended. Contact support.");

        } catch (AuthenticationException e) {
            throw new BadCredentialsException("Invalid email or password");
        }

        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new BadCredentialsException("Invalid email or password"));

        user.recordLogin(clock.instant());
        return issueTokens(user, userAgent, ipAddress);
    }

    // -------------------------------------------------------------------------
    // Refresh — with reuse detection
    // -------------------------------------------------------------------------

    @Transactional
    public AuthDtos.TokenPair refresh(String presentedToken, String userAgent, String ipAddress) {
        Instant now = clock.instant();
        String presentedHash = TokenHasher.sha256Hex(presentedToken);

        RefreshToken stored = refreshTokenRepository.findByTokenHash(presentedHash)
                .orElseThrow(() -> new BadCredentialsException("Invalid refresh token"));

        // Reuse of an already-rotated token. Either an attacker replaying a
        // stolen token, or the legitimate client racing itself. We cannot tell
        // which, so we assume compromise and kill every session for the user.
        // The cost of being wrong is one re-login; the cost of ignoring it is a
        // permanently hijacked account.
        if (stored.wasRotated()) {
            int revoked = refreshTokenRepository.revokeAllForUser(stored.getUser().getId(), now);
            log.warn("Refresh token reuse detected for user id={}; revoked {} sessions",
                    stored.getUser().getId(), revoked);
            throw new BadCredentialsException("Session expired. Please sign in again.");
        }

        if (!stored.isLive(now)) {
            throw new BadCredentialsException("Session expired. Please sign in again.");
        }

        User user = stored.getUser();
        if (user.getStatus() != UserStatus.ACTIVE) {
            refreshTokenRepository.revokeAllForUser(user.getId(), now);
            throw new BadRequestException("ACCOUNT_INACTIVE", "This account is no longer active");
        }

        // Issue the successor first so the old row can point at it.
        String successorRaw = TokenHasher.newOpaqueToken();
        String successorHash = TokenHasher.sha256Hex(successorRaw);
        stored.rotateTo(successorHash, now);

        Instant refreshExpiry = now.plus(properties.security().refreshTokenTtl());
        refreshTokenRepository.save(RefreshToken.issue(
                user, successorHash, now, refreshExpiry, userAgent, ipAddress));

        JwtService.IssuedToken access = jwtService.issueAccessToken(
                user.getId(), user.getEmail(), user.getRole().name());

        return AuthDtos.TokenPair.of(
                access.token(), access.expiresAt(), successorRaw, refreshExpiry, summarise(user));
    }

    // -------------------------------------------------------------------------
    // Logout
    // -------------------------------------------------------------------------

    /** Ends the session the token belongs to. Unknown tokens succeed silently. */
    @Transactional
    public void logout(String presentedToken) {
        refreshTokenRepository.findByTokenHash(TokenHasher.sha256Hex(presentedToken))
                .ifPresent(token -> token.revoke(clock.instant()));
    }

    /** Ends every session for the user. Used on password change and by admins. */
    @Transactional
    public int logoutEverywhere(Long userId) {
        return refreshTokenRepository.revokeAllForUser(userId, clock.instant());
    }

    // -------------------------------------------------------------------------

    private AuthDtos.TokenPair issueTokens(User user, String userAgent, String ipAddress) {
        Instant now = clock.instant();

        JwtService.IssuedToken access = jwtService.issueAccessToken(
                user.getId(), user.getEmail(), user.getRole().name());

        String refreshRaw = TokenHasher.newOpaqueToken();
        Instant refreshExpiry = now.plus(properties.security().refreshTokenTtl());

        refreshTokenRepository.save(RefreshToken.issue(
                user, TokenHasher.sha256Hex(refreshRaw), now, refreshExpiry, userAgent, ipAddress));

        return AuthDtos.TokenPair.of(
                access.token(), access.expiresAt(), refreshRaw, refreshExpiry, summarise(user));
    }

    private AuthDtos.UserSummary summarise(User user) {
        return new AuthDtos.UserSummary(
                user.getId(), user.getEmail(), user.getFullName(), user.getRole(),
                user.isPhoneVerified(), user.getPhone());
    }
}
