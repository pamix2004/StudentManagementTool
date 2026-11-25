package pawel.michon.timeManagement.core_service.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pawel.michon.timeManagement.core_service.dto.CalendarEventDto;
import pawel.michon.timeManagement.core_service.dto.CreateCalendarEventDto;
import pawel.michon.timeManagement.core_service.dto.UpdateCalendarEventDetailsDto;
import pawel.michon.timeManagement.core_service.dto.UpdateCalendarEventTimeDto;
import pawel.michon.timeManagement.core_service.entity.CalendarEvent;
import pawel.michon.timeManagement.core_service.mapper.CalendarEventMapper;
import pawel.michon.timeManagement.core_service.service.CalendarService;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/core-service/calendar")
public class CalendarController {
    @Autowired
    CalendarService calendarService;
    @Autowired
    CalendarEventMapper calendarEventMapper;

    //GET /core-service/calendar?start=2026-11-02T00:00:00&end=2026-11-09T00:00:00
    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<List<CalendarEventDto>> getEvents(@RequestHeader("x-user-id") Integer userId,
                                                            @RequestParam("start") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
                                                            @RequestParam("end") @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end){
        List<CalendarEvent> events = calendarService.getEvents(userId, start, end);
        List<CalendarEventDto> eventDtoList = events.stream().map(event -> calendarEventMapper.toDto(event)).toList();
        return new ResponseEntity<>(eventDtoList, HttpStatus.OK);
    }

    //Called when the user selects a time range on the calendar and fills in the "New event" form
    @PostMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CalendarEventDto> createEvent(@RequestHeader("x-user-id") Integer userId, @RequestBody CreateCalendarEventDto createDto){
        CalendarEvent event = calendarService.createEvent(userId, createDto);

        return new ResponseEntity<>(calendarEventMapper.toDto(event), HttpStatus.CREATED);
    }

    //Called when the user drags an event to another time or resizes it
    @PatchMapping("/{eventId}/time")
    public ResponseEntity<CalendarEventDto> updateEventTime(@RequestHeader("x-user-id") Integer userId, @PathVariable("eventId") Long eventId, @RequestBody UpdateCalendarEventTimeDto timeDto){
        CalendarEvent event = calendarService.updateEventTime(userId, eventId, timeDto);

        return new ResponseEntity<>(calendarEventMapper.toDto(event), HttpStatus.OK);
    }

    //Called when the user clicks an event and saves the "Edit event" form
    @PatchMapping(value = "/{eventId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CalendarEventDto> updateEventDetails(@RequestHeader("x-user-id") Integer userId, @PathVariable("eventId") Long eventId, @RequestBody UpdateCalendarEventDetailsDto detailsDto){
        CalendarEvent event = calendarService.updateEventDetails(userId, eventId, detailsDto);

        return new ResponseEntity<>(calendarEventMapper.toDto(event), HttpStatus.OK);
    }

    //Called when the user clicks "Delete" in the "Edit event" form and confirms
    @DeleteMapping("/{eventId}")
    public ResponseEntity<Void> deleteEvent(@RequestHeader("x-user-id") Integer userId, @PathVariable("eventId") Long eventId){
        calendarService.deleteEvent(userId, eventId);
        return ResponseEntity.noContent().build();
    }

    //Called when the user picks one of their tags in the "Edit event" form. Returns the event with its new list of tags
    //PUT because calling it again with the same tag changes nothing
    @PutMapping(value = "/{eventId}/tags/{tagId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CalendarEventDto> addTagToEvent(@RequestHeader("x-user-id") Integer userId, @PathVariable("eventId") Long eventId, @PathVariable("tagId") Long tagId){
        CalendarEvent event = calendarService.addTagToEvent(userId, eventId, tagId);

        return new ResponseEntity<>(calendarEventMapper.toDto(event), HttpStatus.OK);
    }

    //Called when the user clicks "x" on a tag of the event. Only removes the tag from this event, the tag itself is kept
    @DeleteMapping(value = "/{eventId}/tags/{tagId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<CalendarEventDto> removeTagFromEvent(@RequestHeader("x-user-id") Integer userId, @PathVariable("eventId") Long eventId, @PathVariable("tagId") Long tagId){
        CalendarEvent event = calendarService.removeTagFromEvent(userId, eventId, tagId);

        return new ResponseEntity<>(calendarEventMapper.toDto(event), HttpStatus.OK);
    }
}
