package pawel.michon.timeManagement.core_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import pawel.michon.timeManagement.core_service.entity.PomodoroTimerKind;

//Integer instead of int, so a missing field arrives as null and can be rejected instead of silently becoming 0.
//kind is optional and defaults to FOCUS, the website only starts focus sessions, the Android app also starts breaks
public record StartPomodoroDto(@JsonProperty("duration_minutes") Integer durationMinutes,
                               @JsonProperty("kind") PomodoroTimerKind kind) {
}
