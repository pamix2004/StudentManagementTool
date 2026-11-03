package pawel.michon.timeManagement.core_service.dto;

import java.time.LocalDateTime;
import java.util.List;

//Boolean instead of boolean so a missing allDay field can be detected (it would silently become false otherwise)
//tagIds is optional, null or an empty list means the event has no tags
public record CreateCalendarEventDto(String title, String description, LocalDateTime startTime, LocalDateTime endTime, Boolean allDay, List<Long> tagIds) {
}
