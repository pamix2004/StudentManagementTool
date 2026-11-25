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
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import pawel.michon.timeManagement.core_service.dto.PomodoroDto;
import pawel.michon.timeManagement.core_service.dto.PomodoroEventType;
import pawel.michon.timeManagement.core_service.dto.StartPomodoroDto;
import pawel.michon.timeManagement.core_service.entity.PomodoroTimer;
import pawel.michon.timeManagement.core_service.mapper.PomodoroMapper;
import pawel.michon.timeManagement.core_service.mqRabbit.PomodoroMqPublisher;
import pawel.michon.timeManagement.core_service.service.PomodoroEventService;
import pawel.michon.timeManagement.core_service.service.PomodoroService;

import java.util.Optional;

@RestController
@RequestMapping("/core-service/pomodoro")
public class PomodoroController {

    private final PomodoroService pomodoroService;

    private final PomodoroEventService pomodoroEventService;

    private final PomodoroMapper pomodoroMapper;

    private final PomodoroMqPublisher pomodoroMqPublisher;

    public PomodoroController(PomodoroService pomodoroService, PomodoroEventService pomodoroEventService,
                              PomodoroMapper pomodoroMapper, PomodoroMqPublisher pomodoroMqPublisher) {
        this.pomodoroService = pomodoroService;
        this.pomodoroEventService = pomodoroEventService;
        this.pomodoroMapper = pomodoroMapper;
        this.pomodoroMqPublisher = pomodoroMqPublisher;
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

    /**
     * Server-Sent Events stream, kept open while the Pomodoro page is open. Every change of the timer
     * (start, pause, resume, acknowledge) is sent as a "pomodoro" event with a PomodoroDto.
     * The current timer is sent right away, so a client that reconnects catches up on what it missed.
     * */
    @GetMapping(value = "/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter pomodoroEvents(@RequestHeader("x-user-id") Integer userId) {
        //Read first, so an unknown user gets 404 before the stream is opened
        Optional<PomodoroTimer> timer = pomodoroService.getTimer(userId);
        SseEmitter emitter = pomodoroEventService.subscribe(userId);
        if (timer.isPresent()) {
            pomodoroEventService.sendTo(userId, emitter, pomodoroMapper.toDto(timer.get()));
        }
        return emitter;
    }

    //Called when the user starts a new session on the Pomodoro page. Returns the timer with its end time
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PomodoroDto> startPomodoro(@RequestHeader("x-user-id") Integer userId,
                                                     @RequestBody StartPomodoroDto startDto) {
        PomodoroTimer timer = pomodoroService.startSession(userId, startDto);
        return respondAndNotify(userId, timer, PomodoroEventType.STARTED);
    }

    //Called when the user pauses the running session. Returns the timer with the time that was left
    @PostMapping(value = "/pause", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PomodoroDto> pausePomodoro(@RequestHeader("x-user-id") Integer userId) {
        PomodoroTimer timer = pomodoroService.pauseSession(userId);
        return respondAndNotify(userId, timer, PomodoroEventType.PAUSED);
    }

    //Called when the user resumes a paused session. Returns the timer with its new end time
    @PostMapping(value = "/resume", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PomodoroDto> resumePomodoro(@RequestHeader("x-user-id") Integer userId) {
        PomodoroTimer timer = pomodoroService.resumeSession(userId);
        return respondAndNotify(userId, timer, PomodoroEventType.RESUMED);
    }

    //Called when the user stops the alarm of a finished session. The other devices stop their alarm too
    @PostMapping(value = "/acknowledge", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PomodoroDto> acknowledgePomodoro(@RequestHeader("x-user-id") Integer userId) {
        PomodoroTimer timer = pomodoroService.acknowledgeSession(userId);
        return respondAndNotify(userId, timer, PomodoroEventType.STOPPED);
    }

    //Called when the user cancels a running or paused session. Returns the timer with status ACKNOWLEDGED
    //and no end time. Other devices go back to their start form
    @PostMapping(value = "/reset", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<PomodoroDto> resetPomodoro(@RequestHeader("x-user-id") Integer userId) {
        PomodoroTimer timer = pomodoroService.resetSession(userId);
        return respondAndNotify(userId, timer, PomodoroEventType.RESET);
    }

    //Runs after the service method returned, i.e. after its transaction was committed,
    //so other devices never get a state that could still be rolled back
    private ResponseEntity<PomodoroDto> respondAndNotify(Integer userId, PomodoroTimer timer, PomodoroEventType eventType) {
        PomodoroDto dto = pomodoroMapper.toDto(timer);
        pomodoroEventService.sendToUser(userId, dto);
        pomodoroMqPublisher.publish(userId, eventType);
        return new ResponseEntity<>(dto, HttpStatus.OK);
    }
}
