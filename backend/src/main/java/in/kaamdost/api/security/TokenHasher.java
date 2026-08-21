package in.kaamdost.api.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Hashing for opaque secrets that the server must be able to look up by value:
 * refresh tokens and OTP codes.
 *
 * <p><b>Why SHA-256 and not BCrypt here?</b> BCrypt is deliberately slow and
 * salted per-hash, so you cannot look a value up by its digest — you would have
 * to load every candidate row and compare one at a time. That is correct for
 * passwords (which are low-entropy and guessable) and wrong for these tokens
 * (which are 256 bits of CSPRNG output and cannot be brute-forced). A plain
 * digest gives an indexed unique lookup while still ensuring a database dump
 * contains no usable credentials.
 */
public final class TokenHasher {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();

    private TokenHasher() {
    }

    /** 256 bits of entropy, URL-safe. This is the value the client keeps. */
    public static String newOpaqueToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return URL_ENCODER.encodeToString(bytes);
    }

    /** Fixed 64-character lowercase hex, matching the CHAR(64) columns in V1. */
    public static String sha256Hex(String raw) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            // SHA-256 is mandated by the JCA spec; this cannot happen.
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    /**
     * Length-constant comparison. Overkill for a hash that is already looked up
     * by unique index, but free, and it keeps the habit intact for the OTP path
     * where a timing side channel would be real.
     */
    public static boolean matches(String raw, String expectedHash) {
        return MessageDigest.isEqual(
                sha256Hex(raw).getBytes(StandardCharsets.UTF_8),
                expectedHash.getBytes(StandardCharsets.UTF_8));
    }

    /** Numeric OTP of the requested length, zero-padded, uniformly distributed. */
    public static String newNumericCode(int length) {
        if (length < 4 || length > 9) {
            throw new IllegalArgumentException("OTP length must be between 4 and 9");
        }
        int bound = (int) Math.pow(10, length);
        return String.format("%0" + length + "d", RANDOM.nextInt(bound));
    }
}
