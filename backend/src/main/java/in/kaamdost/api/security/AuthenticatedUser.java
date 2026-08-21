package in.kaamdost.api.security;

import in.kaamdost.api.user.Role;
import in.kaamdost.api.user.User;
import in.kaamdost.api.user.UserStatus;
import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * The principal placed in the SecurityContext.
 *
 * <p>Carries the numeric user id, which is what every service actually needs.
 * Without it, controllers end up re-querying the user by email on every request
 * — one wasted round trip per call, and the reason so many Spring codebases
 * have a {@code userRepository.findByEmail(principal.getUsername())} in every
 * handler.
 */
public class AuthenticatedUser implements UserDetails {

    private final Long id;
    private final String email;
    private final String passwordHash;
    private final Role role;
    private final UserStatus status;

    public AuthenticatedUser(Long id, String email, String passwordHash, Role role, UserStatus status) {
        this.id = id;
        this.email = email;
        this.passwordHash = passwordHash;
        this.role = role;
        this.status = status;
    }

    public static AuthenticatedUser from(User user) {
        return new AuthenticatedUser(
                user.getId(), user.getEmail(), user.getPasswordHash(), user.getRole(), user.getStatus());
    }

    /**
     * Built from JWT claims on stateless requests, so no password hash is
     * present. Never used for authentication decisions — only authorisation.
     */
    public static AuthenticatedUser fromClaims(Long id, String email, Role role) {
        return new AuthenticatedUser(id, email, null, role, UserStatus.ACTIVE);
    }

    public Long getId() {
        return id;
    }

    public Role getRole() {
        return role;
    }

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority(role.authority()));
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public boolean isAccountNonLocked() {
        return status != UserStatus.SUSPENDED;
    }

    @Override
    public boolean isEnabled() {
        return status == UserStatus.ACTIVE;
    }
}
