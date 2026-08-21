package in.kaamdost.api.security;

import in.kaamdost.api.user.Role;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Authenticates requests from the {@code Authorization: Bearer <jwt>} header.
 *
 * <p><b>No database call happens here, by design.</b> The principal is built
 * from the token's own claims. The trade-off: a role change or suspension takes
 * effect only when the current access token expires — at most 15 minutes. That
 * is the price of statelessness, and it is why the access TTL is short and why
 * suspension also revokes every refresh token, capping the window.
 *
 * <p>An invalid token is treated as <em>no</em> token rather than an error. The
 * request continues unauthenticated and the authorisation rules decide: public
 * endpoints still serve, protected ones return 401 from the entry point. Failing
 * loudly here would break public endpoints for anyone holding a stale token.
 */
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(JwtAuthenticationFilter.class);
    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtService jwtService;

    public JwtAuthenticationFilter(JwtService jwtService) {
        this.jwtService = jwtService;
    }

    @Override
    protected void doFilterInternal(@NonNull HttpServletRequest request,
                                    @NonNull HttpServletResponse response,
                                    @NonNull FilterChain filterChain)
            throws ServletException, IOException {

        String token = extractBearerToken(request);

        // Never overwrite an authentication another filter already established.
        if (token != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            jwtService.verify(token).ifPresent(claims -> authenticate(request, claims));
        }

        filterChain.doFilter(request, response);
    }

    private void authenticate(HttpServletRequest request, JwtService.AccessTokenClaims claims) {
        Role role;
        try {
            role = Role.valueOf(claims.role());
        } catch (IllegalArgumentException | NullPointerException e) {
            // Token signed by us but carrying a role that no longer exists.
            log.warn("Rejected token with unknown role claim: {}", claims.role());
            return;
        }

        AuthenticatedUser principal =
                AuthenticatedUser.fromClaims(claims.userId(), claims.email(), role);

        UsernamePasswordAuthenticationToken authentication =
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities());
        authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

        SecurityContextHolder.getContext().setAuthentication(authentication);
    }

    private String extractBearerToken(HttpServletRequest request) {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header == null || !header.startsWith(BEARER_PREFIX)) {
            return null;
        }
        String value = header.substring(BEARER_PREFIX.length()).trim();
        return value.isEmpty() ? null : value;
    }
}
