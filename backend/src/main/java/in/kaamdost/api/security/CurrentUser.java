package in.kaamdost.api.security;

import in.kaamdost.api.common.exception.ForbiddenException;
import java.util.Optional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

/**
 * Reads the authenticated principal out of the SecurityContext.
 *
 * <p>A bean rather than a static helper so services can be unit tested with a
 * stub, and so the {@code SecurityContextHolder} dependency sits in exactly one
 * place instead of being sprinkled through the service layer.
 */
@Component
public class CurrentUser {

    public Optional<AuthenticatedUser> find() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            return Optional.empty();
        }
        if (authentication.getPrincipal() instanceof AuthenticatedUser user) {
            return Optional.of(user);
        }
        return Optional.empty();
    }

    /** For endpoints already behind {@code authenticated()} — absence is a bug. */
    public AuthenticatedUser require() {
        return find().orElseThrow(() -> new ForbiddenException("Authentication required"));
    }

    public Long requireId() {
        return require().getId();
    }
}
