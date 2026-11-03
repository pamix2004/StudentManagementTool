package pawel.michon.timeManagement.core_service.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pawel.michon.timeManagement.core_service.dto.CalendarEventDto;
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

    //Called when the user drags an event to another time or resizes it
    @PatchMapping("/{eventId}/time")
    public ResponseEntity<CalendarEventDto> updateEventTime(@RequestHeader("x-user-id") Integer userId, @PathVariable("eventId") Long eventId, @RequestBody UpdateCalendarEventTimeDto timeDto){
        CalendarEvent event = calendarService.updateEventTime(userId, eventId, timeDto);

        return new ResponseEntity<>(calendarEventMapper.toDto(event), HttpStatus.OK);
    }
}
