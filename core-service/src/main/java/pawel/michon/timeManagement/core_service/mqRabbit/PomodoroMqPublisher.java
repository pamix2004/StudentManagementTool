package pawel.michon.timeManagement.core_service.mqRabbit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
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

    public PomodoroMqPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    public void publish(Integer userId, PomodoroEventType eventType) {
        //Push tokens are not stored yet, so there is no device to send the notification to
        String exponentPushToken = null;

        MqMessage message = MqMessage.pomodoroEvent(new PomodoroEventDetails(exponentPushToken, eventType));
        try {
            rabbitTemplate.convertAndSend(MQConfig.HELPER_QUEUE, message);
        } catch (AmqpException e) {
            //The timer change is already saved, a missing notification must not turn the request into an error
            log.warn("Could not publish Pomodoro event {} of user {}", eventType, userId, e);
        }
    }
}
