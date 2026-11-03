package pawel.michon.timeManagement.core_service.mapper;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.CalendarEventDto;
import pawel.michon.timeManagement.core_service.dto.TagDto;
import pawel.michon.timeManagement.core_service.entity.CalendarEvent;
import pawel.michon.timeManagement.core_service.entity.CalendarEventTag;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Component
public class CalendarEventMapper {
    private final TagMapper tagMapper;

    public CalendarEventMapper(TagMapper tagMapper) {
        this.tagMapper = tagMapper;
    }

    //event.getEventTags() must already be loaded - the repository methods do that with @EntityGraph
    public CalendarEventDto toDto(CalendarEvent event){
        List<TagDto> tags = new ArrayList<>();
        for (CalendarEventTag eventTag : event.getEventTags()) {
            tags.add(tagMapper.toDto(eventTag.getTag()));
        }
        //The database returns the rows in no particular order, sorting keeps the tags in the same place every time
        tags.sort(Comparator.comparing(TagDto::name));

        return new CalendarEventDto(event.getId(), event.getTitle(), event.getDescription(),
                event.getStartTime(), event.getEndTime(), event.isAllDay(), tags);
    }
}
