package pawel.michon.timeManagement.core_service.dto;

import java.util.List;

public record KanbanAggregatorDto(
        KanbanDto kanbanDto,
        List<KanbanColumnDisplayDto> listOfColumns
) {
}
