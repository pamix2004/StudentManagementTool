package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pawel.michon.timeManagement.core_service.entity.CalendarEvent;
import pawel.michon.timeManagement.core_service.entity.User;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface CalendarEventRepository extends JpaRepository<CalendarEvent, Long> {
    List<CalendarEvent> findByUser(User user);
    Optional<CalendarEvent> findByIdAndUser(Long id, User user);
    //Events that overlap the range [rangeStart, rangeEnd) - event starts before the range ends and ends after it starts
    List<CalendarEvent> findByUserAndStartTimeLessThanAndEndTimeGreaterThanOrderByStartTimeAsc(User user, LocalDateTime rangeEnd, LocalDateTime rangeStart);
}
