package pawel.michon.timeManagement.core_service.dto;

import pawel.michon.timeManagement.core_service.entity.KanbanCardPriority;

import java.time.LocalDateTime;
import java.util.List;

public record KanbanCardDisplayDto(Long id, String title, String description, LocalDateTime deadline, KanbanCardPriority priority, boolean archived, LocalDateTime archivedAt, String position, Long kanbanColumnId, List<TagDto> tags) {
}
