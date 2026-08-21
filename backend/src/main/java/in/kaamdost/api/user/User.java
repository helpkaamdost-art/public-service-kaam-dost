package in.kaamdost.api.user;

import in.kaamdost.api.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Locale;

@Entity
@Table(name = "users")
public class User extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String email;

    @Column
    private String phone;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private UserStatus status = UserStatus.ACTIVE;

    @Column(name = "phone_verified_at")
    private Instant phoneVerifiedAt;

    @Column(name = "last_login_at")
    private Instant lastLoginAt;

    /** JPA requires a no-arg constructor; application code should not use it. */
    protected User() {
    }

    private User(String email, String passwordHash, String fullName, Role role) {
        this.email = normaliseEmail(email);
        this.passwordHash = passwordHash;
        this.fullName = fullName;
        this.role = role;
        this.status = UserStatus.ACTIVE;
    }

    /**
     * Factory rather than a public constructor, so there is exactly one path
     * that can produce a User and it always normalises the email.
     */
    public static User register(String email, String passwordHash, String fullName, Role role) {
        return new User(email, passwordHash, fullName, role);
    }

    /**
     * Emails are stored lower-cased and trimmed. The unique index in V1 is on
     * {@code lower(email)}, so skipping this here would let two rows differing
     * only in case reach the database and fail with a confusing 500.
     */
    private static String normaliseEmail(String value) {
        return value == null ? null : value.trim().toLowerCase(Locale.ROOT);
    }

    public boolean isPhoneVerified() {
        return phoneVerifiedAt != null;
    }

    public void markPhoneVerified(String verifiedPhone, Instant when) {
        this.phone = verifiedPhone;
        this.phoneVerifiedAt = when;
    }

    public void recordLogin(Instant when) {
        this.lastLoginAt = when;
    }

    public void changePassword(String newPasswordHash) {
        this.passwordHash = newPasswordHash;
    }

    public void suspend() {
        this.status = UserStatus.SUSPENDED;
    }

    public Long getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public UserStatus getStatus() {
        return status;
    }

    public Instant getPhoneVerifiedAt() {
        return phoneVerifiedAt;
    }

    public Instant getLastLoginAt() {
        return lastLoginAt;
    }
}
