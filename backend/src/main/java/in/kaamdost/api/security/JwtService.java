package in.kaamdost.api.security;

import in.kaamdost.api.config.AppProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

/**
 * Issues and verifies short-lived access tokens.
 *
 * <p>Only the <em>access</em> token is a JWT. Refresh tokens are opaque random
 * strings stored hashed in the database — see {@link RefreshToken}. Making the
 * refresh token a JWT too is a common design, and a bad one: a self-contained
 * refresh token cannot be revoked before it expires, which defeats the entire
 * purpose of having one.
 */
@Service
public class JwtService {

    private static final String CLAIM_ROLE = "role";
    private static final String CLAIM_EMAIL = "email";

    private final SecretKey signingKey;
    private final String issuer;
    private final java.time.Duration accessTtl;
    private final Clock clock;

    public JwtService(AppProperties properties) {
        this(properties, Clock.systemUTC());
    }

    /** Clock is injectable so tests can assert expiry without sleeping. */
    JwtService(AppProperties properties, Clock clock) {
        AppProperties.Security security = properties.security();
        this.signingKey = buildKey(security.jwtSecret());
        this.issuer = security.issuer();
        this.accessTtl = security.accessTokenTtl();
        this.clock = clock;
    }

    /**
     * Accepts either a Base64 secret or a raw passphrase, but rejects anything
     * that yields fewer than 32 bytes. HS256 with a short key is the single
     * most common JWT misconfiguration, and jjwt's own error for it is easy to
     * misread as a library bug.
     */
    private static SecretKey buildKey(String configured) {
        if (configured == null || configured.isBlank()) {
            throw new IllegalStateException("kaamdost.security.jwt-secret is not set");
        }
        byte[] bytes;
        try {
            bytes = Base64.getDecoder().decode(configured);
        } catch (IllegalArgumentException notBase64) {
            bytes = configured.getBytes(StandardCharsets.UTF_8);
        }
        if (bytes.length < 32) {
            throw new IllegalStateException(
                    "jwt-secret must decode to at least 32 bytes for HS256, got " + bytes.length);
        }
        return Keys.hmacShaKeyFor(bytes);
    }

    public IssuedToken issueAccessToken(Long userId, String email, String role) {
        Instant now = clock.instant();
        Instant expiry = now.plus(accessTtl);

        String token = Jwts.builder()
                .id(UUID.randomUUID().toString())
                .issuer(issuer)
                .subject(String.valueOf(userId))
                .claim(CLAIM_EMAIL, email)
                .claim(CLAIM_ROLE, role)
                .issuedAt(Date.from(now))
                .expiration(Date.from(expiry))
                .signWith(signingKey)
                .compact();

        return new IssuedToken(token, expiry);
    }

    /**
     * Returns empty for any token that is expired, tampered with, issued by
     * someone else, or simply malformed. Callers get no detail on which —
     * distinguishing them for the client is an information leak.
     */
    public Optional<AccessTokenClaims> verify(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(signingKey)
                    .requireIssuer(issuer)
                    .clock(() -> Date.from(clock.instant()))
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            return Optional.of(new AccessTokenClaims(
                    Long.valueOf(claims.getSubject()),
                    claims.get(CLAIM_EMAIL, String.class),
                    claims.get(CLAIM_ROLE, String.class)));

        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    public record IssuedToken(String token, Instant expiresAt) {
    }

    public record AccessTokenClaims(Long userId, String email, String role) {
    }
}
