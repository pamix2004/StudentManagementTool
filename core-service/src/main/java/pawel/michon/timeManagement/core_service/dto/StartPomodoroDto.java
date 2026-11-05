package pawel.michon.timeManagement.core_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

//Integer instead of int, so a missing field arrives as null and can be rejected instead of silently becoming 0
public record StartPomodoroDto(@JsonProperty("duration_minutes") Integer durationMinutes) {
}
