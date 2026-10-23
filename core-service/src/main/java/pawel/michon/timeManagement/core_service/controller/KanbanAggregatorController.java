package pawel.michon.timeManagement.core_service.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import pawel.michon.timeManagement.core_service.dto.KanbanAggregatorDto;
import pawel.michon.timeManagement.core_service.dto.KanbanColumnDisplayDto;
import pawel.michon.timeManagement.core_service.dto.KanbanDto;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.KanbanColumn;
import pawel.michon.timeManagement.core_service.mapper.KanbanColumnMapper;
import pawel.michon.timeManagement.core_service.mapper.KanbanMapper;
import pawel.michon.timeManagement.core_service.service.KanbanColumnService;
import pawel.michon.timeManagement.core_service.service.KanbanService;

import java.util.List;

@RestController
public class KanbanAggregatorController {
    @Autowired
    KanbanColumnService kanbanColumnService;

    @Autowired
    KanbanColumnMapper kanbanColumnMapper;

    @Autowired
    KanbanService kanbanService;

    @Autowired
    KanbanMapper kanbanMapper;

    @GetMapping(value = "/core-service/kanban/getData/{kanbanBoardId}",produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<KanbanAggregatorDto> getEntireDataFromKanbanBoard(@RequestHeader("x-user-id") Integer userId, @PathVariable("kanbanBoardId") Integer kanbanBoardId){
        List<KanbanColumn> listOfColumns =  kanbanColumnService.getKanbanColumnData(userId,kanbanBoardId);
        List<KanbanColumnDisplayDto> columnsDto =  listOfColumns.stream().map(kanbanColumn -> kanbanColumnMapper.KanbanToDto(kanbanColumn)).toList();

        Kanban kanbanBoard = kanbanService.getSingleKanbanBoard(userId,kanbanBoardId);
        KanbanDto kanbanDto = kanbanMapper.kanbanToDto(kanbanBoard);

        KanbanAggregatorDto aggregatorDto = new KanbanAggregatorDto(kanbanDto,columnsDto);

        String answer = kanbanDto+"\n"+columnsDto.toString();


        return new ResponseEntity<>(aggregatorDto, HttpStatus.OK);
    }
}

