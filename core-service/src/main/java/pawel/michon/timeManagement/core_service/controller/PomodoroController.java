package pawel.michon.timeManagement.core_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pawel.michon.timeManagement.core_service.dto.PomodoroDto;
import pawel.michon.timeManagement.core_service.dto.StartPomodoroDto;
import pawel.michon.timeManagement.core_service.entity.PomodoroTimer;
import pawel.michon.timeManagement.core_service.mapper.PomodoroMapper;
import pawel.michon.timeManagement.core_service.service.PomodoroService;

import java.util.Optional;

@RestController
@RequestMapping("/core-service/pomodoro")
public class PomodoroController {

    private final PomodoroService pomodoroService;

    private final PomodoroMapper pomodoroMapper;

    public PomodoroController(PomodoroService pomodoroService, PomodoroMapper pomodoroMapper) {
        this.pomodoroService = pomodoroService;
        this.pomodoroMapper = pomodoroMapper;
    }

    //Called when the Pomodoro page opens. 204 when the user has never started a timer
    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PomodoroDto> getPomodoro(@RequestHeader("x-user-id") Integer userId) {
        Optional<PomodoroTimer> timer = pomodoroService.getTimer(userId);
        if (timer.isEmpty()) {
            return ResponseEntity.noContent().build();
        }
        return new ResponseEntity<>(pomodoroMapper.toDto(timer.get()), HttpStatus.OK);
    }

    //Called when the user starts a new session on the Pomodoro page. Returns the timer with its end time
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PomodoroDto> startPomodoro(@RequestHeader("x-user-id") Integer userId,
                                                     @RequestBody StartPomodoroDto startDto) {
        PomodoroTimer timer = pomodoroService.startSession(userId, startDto);
        return new ResponseEntity<>(pomodoroMapper.toDto(timer), HttpStatus.OK);
    }

    //Called when the user pauses the running session. Returns the timer with the time that was left
    @PostMapping(value = "/pause", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PomodoroDto> pausePomodoro(@RequestHeader("x-user-id") Integer userId) {
        PomodoroTimer timer = pomodoroService.pauseSession(userId);
        return new ResponseEntity<>(pomodoroMapper.toDto(timer), HttpStatus.OK);
    }

    //Called when the user resumes a paused session. Returns the timer with its new end time
    @PostMapping(value = "/resume", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PomodoroDto> resumePomodoro(@RequestHeader("x-user-id") Integer userId) {
        PomodoroTimer timer = pomodoroService.resumeSession(userId);
        return new ResponseEntity<>(pomodoroMapper.toDto(timer), HttpStatus.OK);
    }
}
