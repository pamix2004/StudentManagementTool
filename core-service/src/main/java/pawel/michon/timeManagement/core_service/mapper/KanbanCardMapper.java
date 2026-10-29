package pawel.michon.timeManagement.core_service.mapper;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.KanbanCardDisplayDto;
import pawel.michon.timeManagement.core_service.entity.KanbanCard;

@Component
public class KanbanCardMapper {
    public KanbanCardDisplayDto toDto(KanbanCard card){
        return new KanbanCardDisplayDto(card.getId(), card.getTitle(), card.getDescription(), card.getDeadline(),
                card.getPriority(), card.isArchived(), card.getPosition(), card.getKanbanColumn().getId());
    }
}
