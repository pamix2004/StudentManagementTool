package pawel.michon.timeManagement.core_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import pawel.michon.timeManagement.core_service.entity.PomodoroTimerKind;
import pawel.michon.timeManagement.core_service.entity.PomodoroTimerStatus;

import java.time.Instant;

//Instant is serialized with the time zone, e.g. "2026-11-05T14:07:00Z", so every client reads the same moment
//expiresAt is set only while RUNNING, remainingMs only while PAUSED
public record PomodoroDto(@JsonProperty("kind") PomodoroTimerKind kind,
                          @JsonProperty("status") PomodoroTimerStatus status,
                          @JsonProperty("expires_at") Instant expiresAt,
                          @JsonProperty("remaining_ms") Long remainingMs) {
}
