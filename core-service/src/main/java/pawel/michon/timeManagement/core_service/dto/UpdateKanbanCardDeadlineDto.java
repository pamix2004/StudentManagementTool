package pawel.michon.timeManagement.core_service.dto;

import java.time.LocalDateTime;

//null deadline removes the deadline from the card
public record UpdateKanbanCardDeadlineDto(LocalDateTime deadline) {
}
