package pawel.michon.timeManagement.core_service.mqRabbit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;
import pawel.michon.timeManagement.core_service.dto.MqMessage;
import pawel.michon.timeManagement.core_service.dto.PomodoroEventDetails;
import pawel.michon.timeManagement.core_service.dto.PomodoroEventType;
import pawel.michon.timeManagement.core_service.service.PushTokenService;

import java.util.List;

/**
 * Publishes a POMODORO_EVENT message for every change of a timer, helper-service turns it into a push notification
 * for every device of the user.
 * */
@Service
public class PomodoroMqPublisher {

    private static final Logger log = LoggerFactory.getLogger(PomodoroMqPublisher.class);

    private final RabbitTemplate rabbitTemplate;

    private final PushTokenService pushTokenService;

    public PomodoroMqPublisher(RabbitTemplate rabbitTemplate, PushTokenService pushTokenService) {
        this.rabbitTemplate = rabbitTemplate;
        this.pushTokenService = pushTokenService;
    }

    public void publish(Integer userId, PomodoroEventType eventType) {
        //The timer change is already saved, a missing notification must not turn the request into an error
        try {
            List<String> tokens = pushTokenService.getTokensOfUser(userId);
            if (tokens.isEmpty()) {
                log.info("User {} has no registered device, no push for Pomodoro event {}", userId, eventType);
                return;
            }
            MqMessage message = MqMessage.pomodoroEvent(new PomodoroEventDetails(tokens, eventType));
            rabbitTemplate.convertAndSend(MQConfig.HELPER_QUEUE, message);
        } catch (AmqpException | DataAccessException e) {
            log.warn("Could not publish Pomodoro event {} of user {}", eventType, userId, e);
        }
    }
}
