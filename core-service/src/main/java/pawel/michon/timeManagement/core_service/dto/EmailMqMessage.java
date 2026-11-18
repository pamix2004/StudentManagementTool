package pawel.michon.timeManagement.core_service.dto;

/**
 * Message published to the email queue, id is a random UUID so the consumer can tell messages apart
 * */
public record EmailMqMessage(String id, EmailDto email) {
}
