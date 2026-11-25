package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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

    //For every tag of the user that is attached to at least one calendar event: how many of them it is attached to
    @Query("select ct.tag.id as tagId, count(ct) as usageCount from CalendarEventTag ct " +
            "where ct.tag.user.id = :userId group by ct.tag.id")
    List<TagUsageCount> countUsagesPerTag(@Param("userId") int userId);
}
