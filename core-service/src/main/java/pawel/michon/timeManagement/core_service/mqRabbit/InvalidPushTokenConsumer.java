package pawel.michon.timeManagement.core_service.mqRabbit;

import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.InvalidPushTokenDto;
import pawel.michon.timeManagement.core_service.service.PushTokenService;

/**
 * Deletes push tokens that Expo rejected with DeviceNotRegistered (the app was uninstalled or its data was cleared),
 * so no more pushes are sent to them.
 * */
@Component
public class InvalidPushTokenConsumer {

    private final PushTokenService pushTokenService;

    public InvalidPushTokenConsumer(PushTokenService pushTokenService) {
        this.pushTokenService = pushTokenService;
    }

    @RabbitListener(queues = MQConfig.INVALID_PUSH_TOKEN_QUEUE)
    public void onInvalidPushToken(InvalidPushTokenDto message) {
        try {
            pushTokenService.removeInvalidToken(message.expoPushToken());
        } catch (DataAccessException e) {
            //Dropped instead of requeued, otherwise a database that is down would make it redeliver forever.
            //A stale token only costs one rejected push, it is reported again next time
            throw new AmqpRejectAndDontRequeueException("Could not delete invalid push token", e);
        }
    }
}
