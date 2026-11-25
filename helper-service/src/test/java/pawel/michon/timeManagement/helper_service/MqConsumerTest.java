package pawel.michon.timeManagement.helper_service;

import org.junit.jupiter.api.Test;
import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import pawel.michon.timeManagement.helper_service.dto.MqMessageDto;
import pawel.michon.timeManagement.helper_service.service.EmailService;
import pawel.michon.timeManagement.helper_service.service.InvalidPushTokenPublisher;
import pawel.michon.timeManagement.helper_service.service.PushNotificationService;
import pawel.michon.timeManagement.helper_service.service.PushResult;
import tools.jackson.databind.json.JsonMapper;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MqConsumerTest {

    private final JsonMapper jsonMapper = JsonMapper.builder().build();
    private final EmailService emailService = mock(EmailService.class);
    private final PushNotificationService pushNotificationService = mock(PushNotificationService.class);
    private final InvalidPushTokenPublisher invalidPushTokenPublisher = mock(InvalidPushTokenPublisher.class);
    private final MqConsumer consumer = new MqConsumer(emailService, pushNotificationService, invalidPushTokenPublisher, jsonMapper);

    private MqMessageDto read(String json) {
        return jsonMapper.readValue(json, MqMessageDto.class);
    }

    @Test
    void emailEventSendsEmail() {
        consumer.rabbitListener(read("""
                {"id":"1","type":"EMAIL_EVENT","details":
                  {"type":"ACCOUNT_ACTIVATION","destination_mail":"a@b.c","body":"link"}}
                """));

        verify(emailService).sendEmail("a@b.c", "Account activation", "link");
    }

    @Test
    void pomodoroEventDoesNotSendEmail() {
        consumer.rabbitListener(read("""
                {"id":"2","type":"POMODORO_EVENT","details":{"exponentPushTokens":[],"eventType":"STARTED"}}
                """));

        verify(emailService, never()).sendEmail(any(), any(), any());
    }

    @Test
    void pomodoroEventSendsPomodoroSyncPushToEveryDevice() {
        when(pushNotificationService.sendDataNotification(any(), any())).thenReturn(PushResult.SENT);

        consumer.rabbitListener(read("""
                {"id":"5","type":"POMODORO_EVENT",
                 "details":{"exponentPushTokens":["ExponentPushToken[abc]","ExponentPushToken[def]"],"eventType":"PAUSED"}}
                """));

        verify(pushNotificationService).sendDataNotification("ExponentPushToken[abc]", "pomodoro-sync");
        verify(pushNotificationService).sendDataNotification("ExponentPushToken[def]", "pomodoro-sync");
        verify(invalidPushTokenPublisher, never()).publish(any());
    }

    @Test
    void deviceNotRegisteredReportsOnlyThatToken() {
        when(pushNotificationService.sendDataNotification("ExponentPushToken[old]", "pomodoro-sync"))
                .thenReturn(PushResult.DEVICE_NOT_REGISTERED);
        when(pushNotificationService.sendDataNotification("ExponentPushToken[new]", "pomodoro-sync"))
                .thenReturn(PushResult.SENT);

        consumer.rabbitListener(read("""
                {"id":"7","type":"POMODORO_EVENT",
                 "details":{"exponentPushTokens":["ExponentPushToken[old]","ExponentPushToken[new]"],"eventType":"RESET"}}
                """));

        verify(invalidPushTokenPublisher).publish("ExponentPushToken[old]");
        verify(invalidPushTokenPublisher, never()).publish("ExponentPushToken[new]");
    }

    @Test
    void failedPushDoesNotReportToken() {
        when(pushNotificationService.sendDataNotification(any(), any())).thenReturn(PushResult.FAILED);

        consumer.rabbitListener(read("""
                {"id":"8","type":"POMODORO_EVENT",
                 "details":{"exponentPushTokens":["ExponentPushToken[abc]"],"eventType":"STARTED"}}
                """));

        verify(invalidPushTokenPublisher, never()).publish(any());
    }

    @Test
    void pomodoroEventWithoutTokenSendsNoPush() {
        consumer.rabbitListener(read("""
                {"id":"6","type":"POMODORO_EVENT","details":{"exponentPushTokens":[],"eventType":"STARTED"}}
                """));

        verify(pushNotificationService, never()).sendDataNotification(any(), any());
    }

    @Test
    void invalidDetailsAreRejectedWithoutRequeue() {
        MqMessageDto message = read("""
                {"id":"3","type":"POMODORO_EVENT","details":{"eventType":"UNKNOWN"}}
                """);

        assertThrows(AmqpRejectAndDontRequeueException.class, () -> consumer.rabbitListener(message));
    }

    @Test
    void missingDetailsAreRejectedWithoutRequeue() {
        MqMessageDto message = read("""
                {"id":"4","type":"POMODORO_EVENT"}
                """);

        assertThrows(AmqpRejectAndDontRequeueException.class, () -> consumer.rabbitListener(message));
    }
}
