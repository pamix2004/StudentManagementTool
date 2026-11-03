package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pawel.michon.timeManagement.core_service.entity.CalendarEventTag;
import pawel.michon.timeManagement.core_service.entity.CalendarEventTagId;

import java.util.List;

public interface CalendarEventTagRepository extends JpaRepository<CalendarEventTag, CalendarEventTagId> {
    List<CalendarEventTag> findByCalendarEventId(Long calendarEventId);
    List<CalendarEventTag> findByTagId(Long tagId);
    boolean existsByCalendarEventIdAndTagId(Long calendarEventId, Long tagId);
    //Derived delete queries must run inside a transaction - call them from a @Transactional service method
    void deleteByCalendarEventIdAndTagId(Long calendarEventId, Long tagId);
    void deleteByCalendarEventId(Long calendarEventId);
}
