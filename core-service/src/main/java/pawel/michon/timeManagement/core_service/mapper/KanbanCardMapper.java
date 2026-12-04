package pawel.michon.timeManagement.core_service.mapper;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.KanbanCardDisplayDto;
import pawel.michon.timeManagement.core_service.dto.TagDto;
import pawel.michon.timeManagement.core_service.entity.KanbanCard;
import pawel.michon.timeManagement.core_service.entity.KanbanCardTag;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Component
public class KanbanCardMapper {
    private final TagMapper tagMapper;

    public KanbanCardMapper(TagMapper tagMapper) {
        this.tagMapper = tagMapper;
    }

    //card.getCardTags() should already be loaded - the repository methods do that with @EntityGraph
    public KanbanCardDisplayDto toDto(KanbanCard card){
        List<TagDto> tags = new ArrayList<>();
        for (KanbanCardTag cardTag : card.getCardTags()) {
            tags.add(tagMapper.toDto(cardTag.getTag()));
        }
        //The database returns the rows in no particular order, sorting keeps the tags in the same place every time
        tags.sort(Comparator.comparing(TagDto::name));

        //An archived card is not in any column, then kanbanColumnId (and position) are null
        Long kanbanColumnId = null;
        if(card.getKanbanColumn() != null){
            kanbanColumnId = card.getKanbanColumn().getId();
        }

        return new KanbanCardDisplayDto(card.getId(), card.getTitle(), card.getDescription(), card.getDeadline(),
                card.getPriority(), card.isArchived(), card.getArchivedAt(), card.getPosition(), kanbanColumnId, tags);
    }
}
