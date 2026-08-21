package in.kaamdost.api.user;

/**
 * Account role. Mirrors the {@code users_role_chk} constraint in V1.
 *
 * <p>Stored as a string, not an ordinal — an ordinal makes reordering this enum
 * a silent data-corruption event.
 */
public enum Role {

    /** A person looking for a service. */
    USER,

    /** A business or individual offering services. Owns exactly one Provider. */
    PROVIDER,

    /** Internal staff: moderation queue, verification decisions. */
    ADMIN;

    /** Spring Security expects the {@code ROLE_} prefix on authorities. */
    public String authority() {
        return "ROLE_" + name();
    }
}
