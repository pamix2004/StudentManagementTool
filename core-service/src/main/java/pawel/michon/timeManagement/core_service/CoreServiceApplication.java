package pawel.michon.timeManagement.core_service;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

//Scheduling is used for the Pomodoro SSE heartbeat (PomodoroEventService)
@SpringBootApplication
@EnableScheduling
public class CoreServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(CoreServiceApplication.class, args);
	}

}
