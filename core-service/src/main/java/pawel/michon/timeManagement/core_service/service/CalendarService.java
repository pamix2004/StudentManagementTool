package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.UpdateCalendarEventTimeDto;
import pawel.michon.timeManagement.core_service.entity.CalendarEvent;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.CalendarEventRepository;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class CalendarService {
    @Autowired
    UserUtility userUtility;
    @Autowired
    CalendarEventRepository calendarEventRepository;

    //The biggest calendar view (month) shows about 6 weeks, a year is a safe upper limit for one request
    private static final int MAX_RANGE_DAYS = 366;

    /**
     * Returns events of the user that overlap the range [start, end), so events that only partly
     * fall into the range (e.g. start before it) are also returned.
     * */
    public List<CalendarEvent> getEvents(int userId, LocalDateTime start, LocalDateTime end){
        User user = userUtility.getUserOrThrow(userId);

        checkRangeIsValid(start, end);

        return calendarEventRepository.findByUserAndStartTimeLessThanAndEndTimeGreaterThanOrderByStartTimeAsc(user, end, start);
    }

    /**
     * Moves an event to a new time (drag and drop) or changes its length (resize).
     * Dragging between the all-day row and the time grid also changes allDay.
     * */
    @Transactional
    public CalendarEvent updateEventTime(int userId, long eventId, UpdateCalendarEventTimeDto timeDto){
        User user = userUtility.getUserOrThrow(userId);
        CalendarEvent event = getEventOfUserOrThrow(eventId, user);

        checkEventTimeIsValid(timeDto.startTime(), timeDto.endTime());
        if(timeDto.allDay() == null){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "allDay is missing");
        }

        event.setStartTime(timeDto.startTime());
        event.setEndTime(timeDto.endTime());
        event.setAllDay(timeDto.allDay());
        return calendarEventRepository.save(event);
    }

    //The same 404 for a missing event and someone else's event, so nobody can probe ids of other users
    private CalendarEvent getEventOfUserOrThrow(long eventId, User user){
        return calendarEventRepository.findByIdAndUser(eventId, user).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Event not found or you don't have access to it"));
    }

    private void checkEventTimeIsValid(LocalDateTime startTime, LocalDateTime endTime){
        if(startTime == null || endTime == null){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start and end time are required");
        }
        //The database only requires end_time >= start_time, but an event of zero length would not be visible in the calendar
        if(!endTime.isAfter(startTime)){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time must be after start time");
        }
    }

    private void checkRangeIsValid(LocalDateTime start, LocalDateTime end){
        if(!start.isBefore(end)){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Start of the range must be before its end");
        }
        if(start.plusDays(MAX_RANGE_DAYS).isBefore(end)){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Range cannot be longer than " + MAX_RANGE_DAYS + " days");
        }
    }
}
