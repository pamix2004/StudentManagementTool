package pawel.michon.timeManagement.core_service.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pawel.michon.timeManagement.core_service.dto.PomodoroEventType;
import pawel.michon.timeManagement.core_service.mqRabbit.PomodoroMqPublisher;

//Test endpoint, publishes a STARTED Pomodoro event to check that helper-service receives it
@RestController
@RequestMapping("/core-service/rabbitmq")
public class RabbitMqController {

    private final PomodoroMqPublisher pomodoroMqPublisher;

    public RabbitMqController(PomodoroMqPublisher pomodoroMqPublisher) {
        this.pomodoroMqPublisher = pomodoroMqPublisher;
    }

    @PostMapping
    public String sendMessage(@RequestHeader("x-user-id") Integer userId) {
        pomodoroMqPublisher.publish(userId, PomodoroEventType.STARTED);
        return "message sent";
    }
}
