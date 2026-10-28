package pawel.michon.timeManagement.core_service.util;

/**
 * Checks keys produced by the "fractional-indexing" library used on the frontend
 * (default Base62 alphabet). Mirrors validateOrderKey from that library.
 */
public class FractionalIndexUtils {

    private static final String INVALID_MINIMUM = "A" + "0".repeat(26);

    public static boolean isValidFractionalIndex(String key) {
        if (key == null || key.isEmpty()) {
            return false;
        }

        // 1. Must use standard Base62 characters
        if (!key.matches("^[0-9A-Za-z]+$")) {
            return false;
        }

        // 2. Reject the absolute minimum integer bound defined by the spec
        if (INVALID_MINIMUM.equals(key)) {
            return false;
        }

        char head = key.charAt(0);
        int intLength;

        // 3. The head character dictates the length of the integer prefix
        if (head >= 'a' && head <= 'z') {
            intLength = head - 'a' + 2;
        } else if (head >= 'A' && head <= 'Z') {
            intLength = 'Z' - head + 2;
        } else {
            // Keys cannot start with a number (0-9)
            return false;
        }

        // 4. The key must be at least as long as its mandated integer portion
        if (key.length() < intLength) {
            return false;
        }

        // 5. Fractional remainders cannot end in '0' (unnormalized)
        if (key.length() > intLength && key.endsWith("0")) {
            return false;
        }

        return true;
    }
}
