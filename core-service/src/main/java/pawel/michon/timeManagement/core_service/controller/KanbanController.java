package pawel.michon.timeManagement.core_service.controller;

import jakarta.ws.rs.Produces;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pawel.michon.timeManagement.core_service.dto.KanbanDto;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.mapper.KanbanMapper;
import pawel.michon.timeManagement.core_service.repository.KanbanRepository;
import pawel.michon.timeManagement.core_service.service.KanbanService;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.util.List;

@RestController
@RequestMapping("/core-service/kanban")
public class KanbanController {


    @Autowired
    KanbanService kanbanService;
    @Autowired
    KanbanMapper kanbanMapper;


    @GetMapping(produces =  MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<List<KanbanDto>> getKanban(@RequestHeader("x-user-id") Integer userId){
        List<Kanban> listOfKanbanBoards =  kanbanService.getKanbanBoards(userId);
        List<KanbanDto> kanbanDtoList = listOfKanbanBoards.stream().map(kanbanBoard->{
            return kanbanMapper.kanbanToDto(kanbanBoard);
        }).toList();

        return new ResponseEntity<>(kanbanDtoList, HttpStatus.OK);
    }



}
