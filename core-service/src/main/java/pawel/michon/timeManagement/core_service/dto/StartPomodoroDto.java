package pawel.michon.timeManagement.core_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import pawel.michon.timeManagement.core_service.entity.PomodoroTimerKind;

//Integer instead of int, so a missing field arrives as null and can be rejected instead of silently becoming 0.
//kind is optional and defaults to FOCUS, both the website and the Android app send it to start a break
public record StartPomodoroDto(@JsonProperty("duration_minutes") Integer durationMinutes,
                               @JsonProperty("kind") PomodoroTimerKind kind) {
}
