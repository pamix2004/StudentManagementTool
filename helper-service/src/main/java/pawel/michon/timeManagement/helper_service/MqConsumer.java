package pawel.michon.timeManagement.helper_service;

import org.springframework.amqp.AmqpRejectAndDontRequeueException;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.helper_service.dto.EmailDto;
import pawel.michon.timeManagement.helper_service.dto.MqMessageDto;
import pawel.michon.timeManagement.helper_service.dto.PomodoroEventDetailsDto;
import pawel.michon.timeManagement.helper_service.service.EmailService;
import pawel.michon.timeManagement.helper_service.service.InvalidPushTokenPublisher;
import pawel.michon.timeManagement.helper_service.service.PushNotificationService;
import pawel.michon.timeManagement.helper_service.service.PushResult;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

@Component
public class MqConsumer {

    private final EmailService emailService;

    private final PushNotificationService pushNotificationService;

    private final InvalidPushTokenPublisher invalidPushTokenPublisher;

    private final JsonMapper jsonMapper;

    public MqConsumer(EmailService emailService, PushNotificationService pushNotificationService,
                      InvalidPushTokenPublisher invalidPushTokenPublisher, JsonMapper jsonMapper) {
        this.emailService = emailService;
        this.pushNotificationService = pushNotificationService;
        this.invalidPushTokenPublisher = invalidPushTokenPublisher;
        this.jsonMapper = jsonMapper;
    }

    @RabbitListener(queues = MQConfig.HELPER_QUEUE)
    public void rabbitListener(MqMessageDto message){
        System.out.println("Event received:"+message);
        switch (message.type()) {
            case EMAIL_EVENT -> handleEmail(readDetails(message, EmailDto.class));
            case POMODORO_EVENT -> handlePomodoroEvent(readDetails(message, PomodoroEventDetailsDto.class));
        }
    }

    private void handleEmail(EmailDto email) {
        switch(email.type()){
            case "ACCOUNT_ACTIVATION":
                emailService.sendEmail(email.destination_mail(),"Account activation",email.body());
                break;
            case "PASSWORD_RESET":
                emailService.sendEmail(email.destination_mail(),"Set a new password",email.body());
                break;
            case "REGISTRATION_ATTEMPT":
                emailService.sendEmail(email.destination_mail(),"Registration attempt with your email address",email.body());
                break;
            default:
                System.out.println("Unknown email type " + email.type() + ", no email sent");
                break;
        }
    }

    //Every timer change makes each device of the user read the timer from core-service again,
    //the push itself carries no timer data. A failed push to one device does not stop the others
    private void handlePomodoroEvent(PomodoroEventDetailsDto event) {
        List<String> tokens = event.exponentPushTokens();
        if (tokens == null || tokens.isEmpty()) {
            System.out.println("Pomodoro event " + event.eventType() + " has no push token, no push sent");
            return;
        }
        for (String token : tokens) {
            if (token == null || token.isBlank()) {
                continue;
            }
            PushResult result = pushNotificationService.sendDataNotification(token, PushNotificationService.POMODORO_SYNC);
            if (result == PushResult.DEVICE_NOT_REGISTERED) {
                invalidPushTokenPublisher.publish(token);
            }
        }
    }

    //Throwing AmqpRejectAndDontRequeueException drops a broken message,
    //any other exception would put it back on the queue and it would be redelivered forever
    private <T> T readDetails(MqMessageDto message, Class<T> detailsClass) {
        if (message.details() == null || message.details().isNull()) {
            throw new AmqpRejectAndDontRequeueException("Message " + message.id() + " has no details");
        }
        try {
            return jsonMapper.treeToValue(message.details(), detailsClass);
        } catch (JacksonException e) {
            throw new AmqpRejectAndDontRequeueException("Invalid details of message " + message.id(), e);
        }
    }
}
