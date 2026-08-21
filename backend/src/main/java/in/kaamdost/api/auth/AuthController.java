package in.kaamdost.api.auth;

import in.kaamdost.api.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication")
public class AuthController {

    private final AuthService authService;
    private final CurrentUser currentUser;

    public AuthController(AuthService authService, CurrentUser currentUser) {
        this.authService = authService;
        this.currentUser = currentUser;
    }

    @PostMapping("/register")
    @Operation(summary = "Create an account and sign in",
            description = "Role may be USER or PROVIDER. ADMIN is rejected.")
    public ResponseEntity<AuthDtos.TokenPair> register(
            @Valid @RequestBody AuthDtos.RegisterRequest request,
            HttpServletRequest servletRequest) {

        AuthDtos.TokenPair tokens = authService.register(
                request, userAgent(servletRequest), clientIp(servletRequest));
        return ResponseEntity.status(HttpStatus.CREATED).body(tokens);
    }

    @PostMapping("/login")
    @Operation(summary = "Exchange email and password for a token pair")
    public AuthDtos.TokenPair login(@Valid @RequestBody AuthDtos.LoginRequest request,
                                    HttpServletRequest servletRequest) {
        return authService.login(request, userAgent(servletRequest), clientIp(servletRequest));
    }

    @PostMapping("/refresh")
    @Operation(summary = "Rotate the refresh token and get a fresh access token",
            description = "The presented refresh token is invalidated. Reusing it revokes "
                    + "every session for that user, on the assumption it was stolen.")
    public AuthDtos.TokenPair refresh(@Valid @RequestBody AuthDtos.RefreshRequest request,
                                      HttpServletRequest servletRequest) {
        return authService.refresh(
                request.refreshToken(), userAgent(servletRequest), clientIp(servletRequest));
    }

    @PostMapping("/logout")
    @Operation(summary = "End this session")
    public ResponseEntity<Void> logout(@Valid @RequestBody AuthDtos.RefreshRequest request) {
        authService.logout(request.refreshToken());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/logout-all")
    @Operation(summary = "End every session for the signed-in user")
    public ResponseEntity<Void> logoutEverywhere() {
        authService.logoutEverywhere(currentUser.requireId());
        return ResponseEntity.noContent().build();
    }

    private static String userAgent(HttpServletRequest request) {
        return request.getHeader(HttpHeaders.USER_AGENT);
    }

    /**
     * Behind a load balancer the socket address is the proxy, so the forwarded
     * header is preferred — but only the FIRST entry, because everything after
     * it was appended by intermediaries and the whole chain is client-spoofable
     * anyway. This value is for audit context only and is never trusted for an
     * authorisation decision.
     */
    private static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }
}
