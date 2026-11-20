package pawel.michon.timeManagement.helper_service.dto;

//exponentPushToken is the Expo push token of the device to notify, null while core-service does not store tokens
public record PomodoroEventDetailsDto(String exponentPushToken, PomodoroEventType eventType) {
}
