package pawel.michon.timeManagement.helper_service;

import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.helper_service.dto.EmailMqMessageDto;
import pawel.michon.timeManagement.helper_service.service.EmailService;
import pawel.michon.timeManagement.helper_service.dto.EmailDto;

@Component
public class MqConsumer {

    @Autowired
    EmailService emailService;

    @RabbitListener(queues = "q.email")
    public void rabbitListener(EmailMqMessageDto message){
        System.out.println("Event received:"+message);
        switch(message.email().type()){
            case "ACCOUNT_ACTIVATION":
                emailService.sendEmail(message.email().destination_mail(),"Account activation",message.email().body());
                break;
        }
    }

}
