package pawel.michon.timeManagement.helper_service.dto;

import tools.jackson.databind.JsonNode;

/**
 * Message read from the helper-service queue. details is kept as raw JSON, because its class depends on type
 * (EMAIL_EVENT -> EmailDto, POMODORO_EVENT -> PomodoroEventDetailsDto), it is converted in MqConsumer
 * */
public record MqMessageDto(String id, MqMessageType type, JsonNode details) {
}
