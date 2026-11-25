package pawel.michon.timeManagement.core_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto;
import pawel.michon.timeManagement.core_service.service.StatisticsService;

@RestController
@RequestMapping("/core-service/statistics")
public class StatisticsController {

    private final StatisticsService statisticsService;

    public StatisticsController(StatisticsService statisticsService) {
        this.statisticsService = statisticsService;
    }

    //Returns all statistics of the user (flashcards, kanban, calendar, notes, tags) in one response
    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<StatisticsDto> getStatistics(@RequestHeader("x-user-id") Integer userId) {
        return new ResponseEntity<>(statisticsService.getStatistics(userId), HttpStatus.OK);
    }
}
