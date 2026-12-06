package tn.uniresto.util;

import java.util.regex.Pattern;

public class Validator {

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private static final long MAX_PHOTO_SIZE = 2 * 1024 * 1024; // 2 MB

    private Validator() {
        // Utility class — no instantiation
    }

    /**
     * Checks whether the given string is a syntactically valid e-mail address.
     */
    public static boolean isValidEmail(String email) {
        return email != null && EMAIL_PATTERN.matcher(email).matches();
    }

    /**
     * A valid password must contain at least 8 characters.
     */
    public static boolean isValidPassword(String password) {
        return password != null && password.length() >= 8;
    }

    /**
     * A valid name is not blank and at most 60 characters long.
     */
    public static boolean isValidName(String name) {
        return isNotBlank(name) && name.trim().length() <= 60;
    }

    /**
     * Accepts only {@code .jpg}, {@code .jpeg} and {@code .png} files whose
     * size does not exceed 2 MB.
     */
    public static boolean isValidPhoto(String filename, long sizeBytes) {
        if (filename == null || sizeBytes <= 0 || sizeBytes > MAX_PHOTO_SIZE) {
            return false;
        }
        String lower = filename.toLowerCase();
        return lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png");
    }

    /**
     * Returns {@code true} if the value is strictly positive (> 0).
     */
    public static boolean isPositive(int value) {
        return value > 0;
    }

    /**
     * Returns {@code true} if the string is neither {@code null} nor blank.
     */
    public static boolean isNotBlank(String s) {
        return s != null && !s.trim().isEmpty();
    }
}
