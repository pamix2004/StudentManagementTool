package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.CreateCalendarEventDto;
import pawel.michon.timeManagement.core_service.dto.UpdateCalendarEventDetailsDto;
import pawel.michon.timeManagement.core_service.dto.UpdateCalendarEventTimeDto;
import pawel.michon.timeManagement.core_service.entity.CalendarEvent;
import pawel.michon.timeManagement.core_service.entity.CalendarEventTag;
import pawel.michon.timeManagement.core_service.entity.Tag;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.CalendarEventRepository;
import pawel.michon.timeManagement.core_service.repository.CalendarEventTagRepository;
import pawel.michon.timeManagement.core_service.repository.TagRepository;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class CalendarService {
    @Autowired
    UserUtility userUtility;
    @Autowired
    CalendarEventRepository calendarEventRepository;
    @Autowired
    CalendarEventTagRepository calendarEventTagRepository;
    @Autowired
    TagRepository tagRepository;

    //The biggest calendar view (month) shows about 6 weeks, a year is a safe upper limit for one request
    private static final int MAX_RANGE_DAYS = 366;
    //Same as the length of the title column
    private static final int MAX_TITLE_LENGTH = 255;
    private static final int MAX_DESCRIPTION_LENGTH = 5000;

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
     * Creates a new event of the user together with its tags. An empty description is stored as null.
     * Transactional, so the event is not saved when attaching one of the tags fails.
     * */
    @Transactional
    public CalendarEvent createEvent(int userId, CreateCalendarEventDto createDto){
        User user = userUtility.getUserOrThrow(userId);

        checkTitleIsValid(createDto.title());
        checkDescriptionIsValid(createDto.description());
        checkEventTimeIsValid(createDto.startTime(), createDto.endTime());
        if(createDto.allDay() == null){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "allDay is missing");
        }
        List<Tag> tags = getTagsOfUserOrThrow(createDto.tagIds(), user);

        CalendarEvent event = new CalendarEvent();
        event.setUser(user);
        event.setTitle(createDto.title().trim());
        event.setDescription(normalizeDescription(createDto.description()));
        event.setStartTime(createDto.startTime());
        event.setEndTime(createDto.endTime());
        event.setAllDay(createDto.allDay());
        //Saved first, because the rows in calendar_events_tags need the id given by the database
        CalendarEvent savedEvent = calendarEventRepository.save(event);

        for (Tag tag : tags) {
            CalendarEventTag savedEventTag = calendarEventTagRepository.save(new CalendarEventTag(savedEvent, tag));
            //Also added to the event itself, so the returned event already contains its tags
            savedEvent.getEventTags().add(savedEventTag);
        }
        return savedEvent;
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

    /**
     * Changes the title and description of an event. The time is changed separately by updateEventTime.
     * An empty description is stored as null.
     * */
    @Transactional
    public CalendarEvent updateEventDetails(int userId, long eventId, UpdateCalendarEventDetailsDto detailsDto){
        User user = userUtility.getUserOrThrow(userId);
        CalendarEvent event = getEventOfUserOrThrow(eventId, user);

        checkTitleIsValid(detailsDto.title());
        checkDescriptionIsValid(detailsDto.description());

        event.setTitle(detailsDto.title().trim());
        event.setDescription(normalizeDescription(detailsDto.description()));
        return calendarEventRepository.save(event);
    }

    /**
     * Deletes an event for good. The tags themselves are kept, only their connection to this event is removed.
     * */
    @Transactional
    public void deleteEvent(int userId, long eventId){
        User user = userUtility.getUserOrThrow(userId);
        CalendarEvent event = getEventOfUserOrThrow(eventId, user);

        //eventTags has no cascade, so the rows in calendar_events_tags are deleted first,
        //otherwise their foreign key would not let the event be deleted
        calendarEventTagRepository.deleteByCalendarEventId(event.getId());
        calendarEventRepository.delete(event);
    }

    /**
     * Attaches one of the user's tags to an event (adds a row to calendar_events_tags).
     * If the tag is already attached nothing changes, so sending the same request twice is not an error.
     * */
    @Transactional
    public CalendarEvent addTagToEvent(int userId, long eventId, long tagId){
        User user = userUtility.getUserOrThrow(userId);
        CalendarEvent event = getEventOfUserOrThrow(eventId, user);
        //Also checks that the tag belongs to the user
        Tag tag = getTagsOfUserOrThrow(List.of(tagId), user).get(0);

        if(findEventTag(event, tagId) != null){
            return event;
        }

        CalendarEventTag savedEventTag = calendarEventTagRepository.save(new CalendarEventTag(event, tag));
        //Also added to the event itself, so the returned event already contains the new tag
        event.getEventTags().add(savedEventTag);
        return event;
    }

    /**
     * Detaches a tag from an event (deletes its row from calendar_events_tags). The tag itself and the event stay.
     * If the tag is not attached nothing changes, so sending the same request twice is not an error.
     * */
    @Transactional
    public CalendarEvent removeTagFromEvent(int userId, long eventId, long tagId){
        User user = userUtility.getUserOrThrow(userId);
        CalendarEvent event = getEventOfUserOrThrow(eventId, user);

        CalendarEventTag eventTag = findEventTag(event, tagId);
        if(eventTag == null){
            return event;
        }

        calendarEventTagRepository.delete(eventTag);
        //Also removed from the event itself, so the returned event no longer contains the tag
        event.getEventTags().remove(eventTag);
        return event;
    }

    //Returns the row of calendar_events_tags that connects the event with the tag, or null when the tag is not attached
    private CalendarEventTag findEventTag(CalendarEvent event, long tagId){
        for (CalendarEventTag eventTag : event.getEventTags()) {
            if(eventTag.getTag().getId() == tagId){
                return eventTag;
            }
        }
        return null;
    }

    //Trims the description and turns an empty one into null, so "no description" is always stored the same way
    private String normalizeDescription(String description){
        if(description == null || description.isBlank()){
            return null;
        }
        return description.trim();
    }

    //Every tag has to exist and belong to the user, so nobody can attach tags of other users. Duplicate ids are ignored.
    private List<Tag> getTagsOfUserOrThrow(List<Long> tagIds, User user){
        if(tagIds == null || tagIds.isEmpty()){
            return new ArrayList<>();
        }

        Set<Long> uniqueTagIds = new HashSet<>();
        for (Long tagId : tagIds) {
            if(tagId == null){
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tag id cannot be null");
            }
            uniqueTagIds.add(tagId);
        }

        List<Tag> tags = tagRepository.findByIdInAndUserId(uniqueTagIds, user.getId());
        //The same 404 for a missing tag and someone else's tag, like for events
        if(tags.size() != uniqueTagIds.size()){
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Tag not found or you don't have access to it");
        }
        return tags;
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

    private void checkTitleIsValid(String title){
        if(title == null || title.isBlank()){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title cannot be empty");
        }
        if(title.trim().length() > MAX_TITLE_LENGTH){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title cannot be longer than " + MAX_TITLE_LENGTH + " characters");
        }
    }

    //Description is optional, so null is allowed
    private void checkDescriptionIsValid(String description){
        if(description != null && description.length() > MAX_DESCRIPTION_LENGTH){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Description cannot be longer than " + MAX_DESCRIPTION_LENGTH + " characters");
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
