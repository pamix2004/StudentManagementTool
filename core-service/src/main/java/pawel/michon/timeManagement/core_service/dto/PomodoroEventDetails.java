package pawel.michon.timeManagement.core_service.dto;

import java.util.List;

//exponentPushTokens are the Expo push tokens of all devices of the user, helper-service sends one push to each
public record PomodoroEventDetails(List<String> exponentPushTokens, PomodoroEventType eventType) implements MqMessageDetails {
}
