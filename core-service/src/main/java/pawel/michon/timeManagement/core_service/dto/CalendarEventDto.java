package pawel.michon.timeManagement.core_service.dto;

import java.time.LocalDateTime;
import java.util.List;

public record CalendarEventDto(long id, String title, String description, LocalDateTime startTime, LocalDateTime endTime, boolean allDay, List<TagDto> tags) {
}
