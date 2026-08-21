package in.kaamdost.api.user;

public enum UserStatus {
    ACTIVE,
    SUSPENDED,
    /** Soft delete. The row stays so foreign keys and audit history survive. */
    DELETED
}
