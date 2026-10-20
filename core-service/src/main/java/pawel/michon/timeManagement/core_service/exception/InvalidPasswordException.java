package pawel.michon.timeManagement.core_service.exception;

public class InvalidPasswordException extends RuntimeException {

    // Default constructor with a standard message
    public InvalidPasswordException() {
        super("The provided password is invalid.");
    }

    // Constructor that accepts a specific error message
    public InvalidPasswordException(String message) {
        super(message);
    }

    // Constructor that accepts a message and the underlying cause
    public InvalidPasswordException(String message, Throwable cause) {
        super(message, cause);
    }
}
