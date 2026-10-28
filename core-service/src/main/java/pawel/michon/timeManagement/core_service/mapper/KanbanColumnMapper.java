package pawel.michon.timeManagement.core_service.mapper;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.KanbanColumnDisplayDto;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.KanbanColumn;

@Component
public class KanbanColumnMapper {
    public KanbanColumnDisplayDto KanbanToDto(KanbanColumn column){
        KanbanColumnDisplayDto dto = new KanbanColumnDisplayDto(column.getId(), column.getTitle(), column.getWipLimit(), column.getPosition());
        return dto;
    }
}
