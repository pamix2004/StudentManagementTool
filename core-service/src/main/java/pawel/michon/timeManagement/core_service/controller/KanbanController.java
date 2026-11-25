package pawel.michon.timeManagement.core_service.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pawel.michon.timeManagement.core_service.dto.AddKanbanDto;
import pawel.michon.timeManagement.core_service.dto.KanbanDto;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.mapper.KanbanMapper;
import pawel.michon.timeManagement.core_service.service.KanbanService;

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

    @GetMapping("/{kanbanBoard}")
    public ResponseEntity<KanbanDto> getSingleKanbanBoardData(@RequestHeader("x-user-id") Integer userId,@PathVariable("kanbanBoard") Integer kanbanBoard){
        System.out.println("/kanbanBoard");
        Kanban kanban = kanbanService.getSingleKanbanBoard(userId,kanbanBoard);
        KanbanDto kanbanDto = kanbanMapper.kanbanToDto(kanban);
        return new ResponseEntity<>(kanbanDto,HttpStatus.OK);
    }

    //Answers with the created board, so the client gets its id and can show it in the list right away
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<KanbanDto> addKanbanBoard(@RequestHeader("x-user-id") Integer userId,@RequestBody AddKanbanDto kanbanDto) {
        Kanban kanban = kanbanService.addKanbanBoard(userId,kanbanDto);
        return new ResponseEntity<>(kanbanMapper.kanbanToDto(kanban), HttpStatus.CREATED);
    }

    //Deletes the board together with all of its columns and cards. 204, because there is nothing to send back
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteKanbanBoard(@RequestHeader("x-user-id") Integer userId,@PathVariable("id") int kanbanId){
        kanbanService.deleteKanbanBoard(userId,kanbanId);
        return ResponseEntity.noContent().build();
    }

    // PATCH /core-service/kanban/{id}/title/{title}
    @PatchMapping("/{id}/title/{title}")
    public ResponseEntity<Void> updateKanbanBoard(@RequestHeader("x-user-id") Integer userId,
                                                  @PathVariable("id") int kanbanId,
                                                  @PathVariable("title") String title) {
        kanbanService.editKanbanBoard(userId, kanbanId, title);
        //it returns 204, as we don't really need any body
        return ResponseEntity.noContent().build();
    }








}
