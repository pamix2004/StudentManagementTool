package pawel.michon.timeManagement.core_service.mapper;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.CalendarEventDto;
import pawel.michon.timeManagement.core_service.entity.CalendarEvent;

@Component
public class CalendarEventMapper {
    public CalendarEventDto toDto(CalendarEvent event){
        return new CalendarEventDto(event.getId(), event.getTitle(), event.getDescription(),
                event.getStartTime(), event.getEndTime(), event.isAllDay());
    }
}
