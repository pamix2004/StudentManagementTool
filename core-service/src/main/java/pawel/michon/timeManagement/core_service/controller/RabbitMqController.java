package pawel.michon.timeManagement.core_service.controller;

import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pawel.michon.timeManagement.core_service.dto.MqMessageTest;

@RestController
@RequestMapping("/core-service/rabbitmq")
public class RabbitMqController {

    @Autowired
    private RabbitTemplate rabbitTemplate;

    @PostMapping
    public String sendMessage() {
        MqMessageTest message = new MqMessageTest("1", "hello from core-service");
        rabbitTemplate.convertAndSend("q.email", message);
        return "message sent";
    }



}
