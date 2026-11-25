package pawel.michon.timeManagement.core_service;

import org.junit.jupiter.api.Test;
import pawel.michon.timeManagement.core_service.dto.EmailDto;
import pawel.michon.timeManagement.core_service.dto.MqMessage;
import pawel.michon.timeManagement.core_service.dto.PomodoroEventDetails;
import pawel.michon.timeManagement.core_service.dto.PomodoroEventType;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

//Checks the JSON that helper-service receives
class MqMessageTest {

    private final JsonMapper jsonMapper = JsonMapper.builder().build();

    @Test
    void pomodoroEventJson() {
        MqMessage message = MqMessage.pomodoroEvent(new PomodoroEventDetails(List.of("ExponentPushToken[a]", "ExponentPushToken[b]"), PomodoroEventType.STOPPED));

        JsonNode json = jsonMapper.valueToTree(message);

        assertEquals(message.id(), json.get("id").asString());
        assertEquals("POMODORO_EVENT", json.get("type").asString());
        assertEquals("STOPPED", json.get("details").get("eventType").asString());
        JsonNode tokens = json.get("details").get("exponentPushTokens");
        assertTrue(tokens.isArray());
        assertEquals(2, tokens.size());
        assertEquals("ExponentPushToken[a]", tokens.get(0).asString());
    }

    @Test
    void emailEventJson() {
        MqMessage message = MqMessage.email(new EmailDto("ACCOUNT_ACTIVATION", "a@b.c", "link"));

        JsonNode json = jsonMapper.valueToTree(message);

        assertEquals("EMAIL_EVENT", json.get("type").asString());
        assertEquals("a@b.c", json.get("details").get("destination_mail").asString());
    }
}
