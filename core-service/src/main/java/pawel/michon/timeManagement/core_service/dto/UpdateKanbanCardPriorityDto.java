package pawel.michon.timeManagement.core_service.dto;

import pawel.michon.timeManagement.core_service.entity.KanbanCardPriority;

//null priority removes the priority from the card
public record UpdateKanbanCardPriorityDto(KanbanCardPriority priority) {
}
