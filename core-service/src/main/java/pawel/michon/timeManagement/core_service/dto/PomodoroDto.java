package pawel.michon.timeManagement.core_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.time.Instant;

//Instant is serialized with the time zone, e.g. "2026-11-05T14:07:00Z", so every client reads the same moment
public record PomodoroDto(@JsonProperty("expires_at") Instant expiresAt) {
}
