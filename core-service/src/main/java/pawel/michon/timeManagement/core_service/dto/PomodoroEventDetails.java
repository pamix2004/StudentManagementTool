package pawel.michon.timeManagement.core_service.dto;

//exponentPushToken is the Expo push token of the device to notify, null while tokens are not stored yet
public record PomodoroEventDetails(String exponentPushToken, PomodoroEventType eventType) implements MqMessageDetails {
}
