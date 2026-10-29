package pawel.michon.timeManagement.core_service.dto;

import pawel.michon.timeManagement.core_service.entity.KanbanCardPriority;

import java.time.LocalDateTime;

public record AddKanbanCardDto(String title, String description, LocalDateTime deadline, KanbanCardPriority priority, Long kanbanColumnId, String position) {
}
