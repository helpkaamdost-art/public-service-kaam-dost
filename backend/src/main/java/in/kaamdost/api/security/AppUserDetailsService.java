package in.kaamdost.api.security;

import in.kaamdost.api.user.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Loads users for the password-login path only. Token-authenticated requests
 * never come through here — see {@link JwtAuthenticationFilter}.
 */
@Service
public class AppUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    public AppUserDetailsService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        return userRepository.findByEmailIgnoreCase(email)
                .map(AuthenticatedUser::from)
                // Deliberately vague. "No account with that email" tells an
                // attacker which addresses are registered.
                .orElseThrow(() -> new UsernameNotFoundException("Invalid credentials"));
    }
}
