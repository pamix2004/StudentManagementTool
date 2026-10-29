package pawel.michon.timeManagement.core_service.dto;

import pawel.michon.timeManagement.core_service.entity.KanbanCardPriority;

import java.time.LocalDateTime;

public record KanbanCardDisplayDto(Long id, String title, String description, LocalDateTime deadline, KanbanCardPriority priority, boolean archived, String position, Long kanbanColumnId) {
}
