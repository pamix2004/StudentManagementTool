package pawel.michon.timeManagement.core_service.dto;

import java.time.LocalDateTime;

//Boolean instead of boolean so a missing allDay field can be detected (it would silently become false otherwise)
public record CreateCalendarEventDto(String title, String description, LocalDateTime startTime, LocalDateTime endTime, Boolean allDay) {
}
