package pawel.michon.timeManagement.helper_service.dto;

import java.util.List;

//exponentPushTokens are the Expo push tokens of all devices of the user, empty or null when there is no device
public record PomodoroEventDetailsDto(List<String> exponentPushTokens, PomodoroEventType eventType) {
}
