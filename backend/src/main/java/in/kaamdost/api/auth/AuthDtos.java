package in.kaamdost.api.auth;

import in.kaamdost.api.user.Role;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;

/**
 * Request and response shapes for the auth endpoints.
 *
 * <p>Grouped as nested records in one holder rather than a dozen single-record
 * files. They are only ever used together, and this keeps the wire contract for
 * a whole module readable on one screen.
 */
public final class AuthDtos {

    private AuthDtos() {
    }

    @Schema(description = "New account details")
    public record RegisterRequest(
            @NotBlank @Email @Size(max = 255)
            String email,

            /**
             * Length is the only rule enforced. Composition rules ("one digit,
             * one symbol") measurably push people towards Password1! patterns;
             * NIST SP 800-63B recommends length plus a breach check instead.
             */
            @NotBlank @Size(min = 10, max = 128,
                    message = "Password must be at least 10 characters")
            String password,

            @NotBlank @Size(max = 120)
            String fullName,

            @Schema(description = "USER or PROVIDER. ADMIN cannot be self-assigned.")
            Role role
    ) {
    }

    @Schema(description = "Email and password login")
    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {
    }

    public record RefreshRequest(
            @NotBlank String refreshToken
    ) {
    }

    @Schema(description = "Access token plus the rotating refresh token")
    public record TokenPair(
            String accessToken,
            Instant accessTokenExpiresAt,
            String refreshToken,
            Instant refreshTokenExpiresAt,
            String tokenType,
            UserSummary user
    ) {
        public static TokenPair of(String access, Instant accessExpiry,
                                   String refresh, Instant refreshExpiry, UserSummary user) {
            return new TokenPair(access, accessExpiry, refresh, refreshExpiry, "Bearer", user);
        }
    }

    public record UserSummary(
            Long id,
            String email,
            String fullName,
            Role role,
            boolean phoneVerified,
            @Pattern(regexp = "\\+?[0-9]{10,15}") String phone
    ) {
    }
}
