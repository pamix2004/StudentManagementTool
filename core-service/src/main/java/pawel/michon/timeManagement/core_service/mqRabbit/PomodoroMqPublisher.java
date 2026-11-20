package pawel.michon.timeManagement.core_service.mqRabbit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import pawel.michon.timeManagement.core_service.dto.MqMessage;
import pawel.michon.timeManagement.core_service.dto.PomodoroEventDetails;
import pawel.michon.timeManagement.core_service.dto.PomodoroEventType;

/**
 * Publishes a POMODORO_EVENT message for every change of a timer, helper-service turns it into a push notification.
 * */
@Service
public class PomodoroMqPublisher {

    private static final Logger log = LoggerFactory.getLogger(PomodoroMqPublisher.class);

    private final RabbitTemplate rabbitTemplate;

    //Push tokens are not stored per user yet, so every event goes to the one device set in app.expoPushToken.
    //null when the property is empty, helper-service then sends no push
    private final String exponentPushToken;

    public PomodoroMqPublisher(RabbitTemplate rabbitTemplate, @Value("${app.expoPushToken:}") String exponentPushToken) {
        this.rabbitTemplate = rabbitTemplate;
        this.exponentPushToken = exponentPushToken.isBlank() ? null : exponentPushToken.trim();
    }

    public void publish(Integer userId, PomodoroEventType eventType) {
        MqMessage message = MqMessage.pomodoroEvent(new PomodoroEventDetails(exponentPushToken, eventType));
        try {
            rabbitTemplate.convertAndSend(MQConfig.HELPER_QUEUE, message);
        } catch (AmqpException e) {
            //The timer change is already saved, a missing notification must not turn the request into an error
            log.warn("Could not publish Pomodoro event {} of user {}", eventType, userId, e);
        }
    }
}
