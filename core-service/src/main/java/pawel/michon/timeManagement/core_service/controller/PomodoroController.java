package pawel.michon.timeManagement.core_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pawel.michon.timeManagement.core_service.dto.PomodoroDto;
import pawel.michon.timeManagement.core_service.dto.StartPomodoroDto;
import pawel.michon.timeManagement.core_service.service.PomodoroService;

@RestController
@RequestMapping("/core-service/pomodoro")
public class PomodoroController {

    private final PomodoroService pomodoroService;

    public PomodoroController(PomodoroService pomodoroService) {
        this.pomodoroService = pomodoroService;
    }

    //Called when the user starts a session on the Pomodoro page. Returns when the new session ends
    //The user id is not used yet, but requiring the header keeps the endpoint for logged-in users only
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PomodoroDto> startPomodoro(@RequestHeader("x-user-id") Integer userId,
                                                     @RequestBody StartPomodoroDto startDto) {
        return new ResponseEntity<>(new PomodoroDto(pomodoroService.startSession(startDto)), HttpStatus.OK);
    }
}
