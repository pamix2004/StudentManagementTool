package pawel.michon.timeManagement.core_service.service;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.StartPomodoroDto;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class PomodoroService {

    private static final int MIN_DURATION_MINUTES = 1;
    private static final int MAX_DURATION_MINUTES = 60;

    //Starts a new session every time it is called, the client only keeps the returned end time
    public Instant startSession(StartPomodoroDto startDto) {
        Integer durationMinutes = startDto.durationMinutes();
        if (durationMinutes == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Session length is missing");
        }
        if (durationMinutes < MIN_DURATION_MINUTES || durationMinutes > MAX_DURATION_MINUTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Session length must be between " + MIN_DURATION_MINUTES + " and " + MAX_DURATION_MINUTES + " minutes");
        }

        //Whole seconds, because JavaScript Date only reads up to 3 fractional digits
        return Instant.now().plus(Duration.ofMinutes(durationMinutes)).truncatedTo(ChronoUnit.SECONDS);
    }
}
