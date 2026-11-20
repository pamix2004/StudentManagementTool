package pawel.michon.timeManagement.helper_service.dto;

//exponentPushToken is the Expo push token of the device to notify, null when core-service has no device to notify
public record PomodoroEventDetailsDto(String exponentPushToken, PomodoroEventType eventType) {
}
