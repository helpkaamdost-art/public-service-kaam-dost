package in.kaamdost.api.security;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import in.kaamdost.api.user.User;
import java.time.Instant;

/**
 * A single refresh-token grant.
 *
 * <p>Rotation model: every use issues a new token and marks the old one
 * {@code revoked} with {@code replacedBy} pointing at its successor. If a token
 * that has already been replaced is presented again, that is either a replay by
 * an attacker or a stolen token being used in parallel with the real client —
 * either way the whole family is revoked. This is the standard OAuth 2.0
 * refresh-token rotation defence, and it is the reason refresh tokens are rows
 * rather than self-contained JWTs.
 */
@Entity
@Table(name = "refresh_tokens")
public class RefreshToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "token_hash", nullable = false, length = 64)
    private String tokenHash;

    @Column(name = "issued_at", nullable = false)
    private Instant issuedAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Column(name = "replaced_by", length = 64)
    private String replacedBy;

    @Column(name = "user_agent", length = 300)
    private String userAgent;

    @Column(name = "ip_address", length = 45)
    private String ipAddress;

    protected RefreshToken() {
    }

    public static RefreshToken issue(User user, String tokenHash, Instant now, Instant expiresAt,
                                     String userAgent, String ipAddress) {
        RefreshToken token = new RefreshToken();
        token.user = user;
        token.tokenHash = tokenHash;
        token.issuedAt = now;
        token.expiresAt = expiresAt;
        token.userAgent = truncate(userAgent, 300);
        token.ipAddress = truncate(ipAddress, 45);
        return token;
    }

    /** A spoofed User-Agent header must not be able to fail an insert. */
    private static String truncate(String value, int max) {
        if (value == null) {
            return null;
        }
        return value.length() <= max ? value : value.substring(0, max);
    }

    public boolean isLive(Instant now) {
        return revokedAt == null && now.isBefore(expiresAt);
    }

    public boolean wasRotated() {
        return replacedBy != null;
    }

    public void rotateTo(String successorHash, Instant now) {
        this.replacedBy = successorHash;
        this.revokedAt = now;
    }

    public void revoke(Instant now) {
        if (this.revokedAt == null) {
            this.revokedAt = now;
        }
    }

    public Long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public String getTokenHash() {
        return tokenHash;
    }

    public Instant getIssuedAt() {
        return issuedAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getRevokedAt() {
        return revokedAt;
    }

    public String getReplacedBy() {
        return replacedBy;
    }
}
