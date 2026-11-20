package pawel.michon.timeManagement.core_service.dto;

import java.util.UUID;

/**
 * Message published to the helper-service queue, id is a random UUID so the consumer can tell messages apart.
 * The type says which class the details are, e.g. {"id": "...", "type": "POMODORO_EVENT", "details": {...}}
 * */
public record MqMessage(String id, MqMessageType type, MqMessageDetails details) {

    public static MqMessage email(EmailDto email) {
        return new MqMessage(UUID.randomUUID().toString(), MqMessageType.EMAIL_EVENT, email);
    }

    public static MqMessage pomodoroEvent(PomodoroEventDetails details) {
        return new MqMessage(UUID.randomUUID().toString(), MqMessageType.POMODORO_EVENT, details);
    }
}
