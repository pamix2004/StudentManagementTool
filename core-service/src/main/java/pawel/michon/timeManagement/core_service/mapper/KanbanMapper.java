package pawel.michon.timeManagement.core_service.mapper;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.KanbanDto;
import pawel.michon.timeManagement.core_service.entity.Kanban;

@Component
public class KanbanMapper {
    public KanbanDto kanbanToDto(Kanban kanbanBoard){
        KanbanDto kanbanDto = new KanbanDto(kanbanBoard.getId(),kanbanBoard.getTitle());
        return kanbanDto;
    }
}
