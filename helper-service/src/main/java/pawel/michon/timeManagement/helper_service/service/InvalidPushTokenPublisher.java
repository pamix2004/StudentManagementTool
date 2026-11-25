package pawel.michon.timeManagement.helper_service.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import pawel.michon.timeManagement.helper_service.MQConfig;
import pawel.michon.timeManagement.helper_service.dto.InvalidPushTokenDto;

/**
 * Tells core-service to delete a push token that Expo rejected with DeviceNotRegistered.
 * helper-service has no database, so the delete itself happens in core-service.
 * */
@Service
public class InvalidPushTokenPublisher {

    private static final Logger log = LoggerFactory.getLogger(InvalidPushTokenPublisher.class);

    private final RabbitTemplate rabbitTemplate;

    public InvalidPushTokenPublisher(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    //Never throws, a token that is not deleted now is reported again after the next rejected push
    public void publish(String exponentPushToken) {
        try {
            rabbitTemplate.convertAndSend(MQConfig.INVALID_PUSH_TOKEN_QUEUE, new InvalidPushTokenDto(exponentPushToken));
        } catch (AmqpException e) {
            log.warn("Could not report invalid push token {}", exponentPushToken, e);
        }
    }
}
