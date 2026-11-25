package pawel.michon.timeManagement.core_service.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.StartPomodoroDto;
import pawel.michon.timeManagement.core_service.entity.PomodoroTimer;
import pawel.michon.timeManagement.core_service.entity.PomodoroTimerKind;
import pawel.michon.timeManagement.core_service.entity.PomodoroTimerStatus;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.PomodoroTimerRepository;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

@Service
public class PomodoroService {

    private static final int MIN_DURATION_MINUTES = 1;
    private static final int MAX_DURATION_MINUTES = 60;

    private final PomodoroTimerRepository pomodoroTimerRepository;
    private final UserUtility userUtility;

    public PomodoroService(PomodoroTimerRepository pomodoroTimerRepository, UserUtility userUtility) {
        this.pomodoroTimerRepository = pomodoroTimerRepository;
        this.userUtility = userUtility;
    }

    //Empty when the user has never started a timer
    @Transactional(readOnly = true)
    public Optional<PomodoroTimer> getTimer(Integer userId) {
        User user = userUtility.getUserOrThrow(userId);
        return pomodoroTimerRepository.findByUserId(user.getId());
    }

    /**
     * Starts a new focus session. The user's only timer is created on the first start and reused afterwards.
     * A paused session is discarded, a session that is still running is rejected.
     * */
    @Transactional
    public PomodoroTimer startSession(Integer userId, StartPomodoroDto startDto) {
        Integer durationMinutes = null;
        PomodoroTimerKind kind = null;
        if (startDto != null) {
            durationMinutes = startDto.durationMinutes();
            kind = startDto.kind();
        }
        if (kind == null) {
            kind = PomodoroTimerKind.FOCUS;
        }
        if (durationMinutes == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Session length is missing");
        }
        if (durationMinutes < MIN_DURATION_MINUTES || durationMinutes > MAX_DURATION_MINUTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Session length must be between " + MIN_DURATION_MINUTES + " and " + MAX_DURATION_MINUTES + " minutes");
        }

        User user = userUtility.getUserOrThrow(userId);
        Instant now = Instant.now();

        PomodoroTimer timer = pomodoroTimerRepository.findByUserId(user.getId()).orElse(null);
        if (timer == null) {
            timer = new PomodoroTimer();
            timer.setUser(user);
        } else if (isRunning(timer, now)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A Pomodoro session is already running");
        }

        timer.setKind(kind);
        timer.setStatus(PomodoroTimerStatus.RUNNING);
        //Whole seconds, because JavaScript Date only reads up to 3 fractional digits
        timer.setExpiresAt(now.plus(Duration.ofMinutes(durationMinutes)).truncatedTo(ChronoUnit.SECONDS));
        timer.setRemainingMs(null);
        return pomodoroTimerRepository.save(timer);
    }

    //Stops the running session and remembers how much time was left, so it can be resumed later
    @Transactional
    public PomodoroTimer pauseSession(Integer userId) {
        PomodoroTimer timer = getTimerOrThrow(userId);
        Instant now = Instant.now();
        if (!isRunning(timer, now)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "There is no running Pomodoro session to pause");
        }

        timer.setStatus(PomodoroTimerStatus.PAUSED);
        timer.setRemainingMs(Duration.between(now, timer.getExpiresAt()).toMillis());
        timer.setExpiresAt(null);
        return pomodoroTimerRepository.save(timer);
    }

    //Continues a paused session with the time that was left when it was paused
    @Transactional
    public PomodoroTimer resumeSession(Integer userId) {
        PomodoroTimer timer = getTimerOrThrow(userId);
        if (timer.getStatus() != PomodoroTimerStatus.PAUSED || timer.getRemainingMs() == null || timer.getRemainingMs() <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "There is no paused Pomodoro session to resume");
        }

        timer.setStatus(PomodoroTimerStatus.RUNNING);
        //Milliseconds, because JavaScript Date only reads up to 3 fractional digits
        timer.setExpiresAt(Instant.now().plusMillis(timer.getRemainingMs()).truncatedTo(ChronoUnit.MILLIS));
        timer.setRemainingMs(null);
        return pomodoroTimerRepository.save(timer);
    }

    /**
     * Marks a finished session as acknowledged, i.e. the user stopped the alarm on one of their devices.
     * Calling it again is fine, two devices may stop the alarm at the same moment.
     * A session that has not finished yet is rejected, so a stray click cannot end it early.
     * */
    @Transactional
    public PomodoroTimer acknowledgeSession(Integer userId) {
        PomodoroTimer timer = getTimerOrThrow(userId);
        if (timer.getStatus() == PomodoroTimerStatus.ACKNOWLEDGED) {
            return timer;
        }
        if (timer.getStatus() != PomodoroTimerStatus.RUNNING || isRunning(timer, Instant.now())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "There is no finished Pomodoro session to acknowledge");
        }

        //expiresAt is kept, so it is still visible when the session ended
        timer.setStatus(PomodoroTimerStatus.ACKNOWLEDGED);
        return pomodoroTimerRepository.save(timer);
    }

    /**
     * Cancels the session before it finished, e.g. "Reset" in the Android app. Works while running, paused or finished.
     * Unlike acknowledgeSession, expiresAt is cleared, so other devices can tell a cancelled session (expires_at null)
     * from one whose alarm was stopped (expires_at kept). Calling it again is fine.
     * */
    @Transactional
    public PomodoroTimer resetSession(Integer userId) {
        PomodoroTimer timer = getTimerOrThrow(userId);
        if (timer.getStatus() == PomodoroTimerStatus.ACKNOWLEDGED) {
            return timer;
        }

        timer.setStatus(PomodoroTimerStatus.ACKNOWLEDGED);
        timer.setExpiresAt(null);
        timer.setRemainingMs(null);
        return pomodoroTimerRepository.save(timer);
    }

    //There is no IDLE status: a RUNNING timer whose end time has passed counts as finished
    private boolean isRunning(PomodoroTimer timer, Instant now) {
        return timer.getStatus() == PomodoroTimerStatus.RUNNING
                && timer.getExpiresAt() != null
                && timer.getExpiresAt().isAfter(now);
    }

    private PomodoroTimer getTimerOrThrow(Integer userId) {
        User user = userUtility.getUserOrThrow(userId);
        return pomodoroTimerRepository.findByUserId(user.getId()).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.CONFLICT, "You have not started a Pomodoro session yet"));
    }
}
