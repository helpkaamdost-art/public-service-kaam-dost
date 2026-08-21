package in.kaamdost.api.config;

import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Typed configuration for everything under the {@code kaamdost.*} prefix.
 *
 * <p>Records give constructor binding and immutability for free. Anything
 * misspelled in application.yml fails at startup rather than silently binding
 * to a default, which is the whole point of not using {@code @Value}.
 */
@ConfigurationProperties(prefix = "kaamdost")
public record AppProperties(
        Security security,
        Otp otp,
        boolean demoData
) {

    public record Security(
            /** Base64-encoded HMAC key. Must decode to at least 32 bytes for HS256. */
            String jwtSecret,
            Duration accessTokenTtl,
            Duration refreshTokenTtl,
            String issuer,
            List<String> corsAllowedOrigins
    ) {
    }

    public record Otp(
            int length,
            Duration ttl,
            int maxAttempts,
            Duration resendCooldown
    ) {
    }
}
