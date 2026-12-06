package tn.uniresto.util;

import org.mindrot.jbcrypt.BCrypt;

public class PasswordUtil {

    private PasswordUtil() {
        // Utility class — no instantiation
    }

    /**
     * Hashes the given plain-text password using BCrypt with a cost factor of 12.
     */
    public static String hash(String password) {
        return BCrypt.hashpw(password, BCrypt.gensalt(12));
    }

    /**
     * Verifies a plain-text password against a BCrypt hash.
     */
    public static boolean verify(String password, String hash) {
        return BCrypt.checkpw(password, hash);
    }
}
