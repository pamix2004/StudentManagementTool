package pawel.michon.timeManagement.core_service.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pawel.michon.timeManagement.core_service.dto.AddKanbanColumnDto;
import pawel.michon.timeManagement.core_service.dto.KanbanColumnDisplayDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanColumnPositionDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanColumnTitleDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanColumnWipLimitDto;
import pawel.michon.timeManagement.core_service.entity.KanbanColumn;
import pawel.michon.timeManagement.core_service.mapper.KanbanColumnMapper;
import pawel.michon.timeManagement.core_service.service.KanbanColumnService;

import java.util.List;

@RestController
@RequestMapping("/core-service/kanbanColumn")
public class KanbanColumnController {

    @Autowired
    KanbanColumnService kanbanColumnService;

    @Autowired
    KanbanColumnMapper kanbanColumnMapper;

    @GetMapping("/table/{kanbanBoardId}")
    public ResponseEntity<String> getKanbanColumns(@RequestHeader("x-user-id") Integer userId,@PathVariable("kanbanBoardId")Integer kanbanBoardId){
        List<KanbanColumn> listOfColumns =  kanbanColumnService.getKanbanColumnData(userId,kanbanBoardId);
        return new ResponseEntity<>(listOfColumns.toString(),HttpStatus.OK);
    }

    @PostMapping()
    public ResponseEntity<KanbanColumnDisplayDto> addKanbanColumn(@RequestHeader("x-user-id") Integer userId, @RequestBody AddKanbanColumnDto columnDto){
        KanbanColumn column = kanbanColumnService.addKanbanColumn(userId,columnDto);
        KanbanColumnDisplayDto columnDtoResponse =  kanbanColumnMapper.KanbanToDto(column);
        return new ResponseEntity<>(columnDtoResponse, HttpStatus.CREATED);
    }

    @PatchMapping("/{columnId}/position")
    public ResponseEntity<KanbanColumnDisplayDto> updateKanbanColumnPosition(@RequestHeader("x-user-id") Integer userId, @PathVariable("columnId") Long columnId, @RequestBody UpdateKanbanColumnPositionDto positionDto){
        KanbanColumn column = kanbanColumnService.updateKanbanColumnPosition(userId, columnId, positionDto);
        return new ResponseEntity<>(kanbanColumnMapper.KanbanToDto(column), HttpStatus.OK);
    }

    @PatchMapping("/{columnId}/title")
    public ResponseEntity<KanbanColumnDisplayDto> updateKanbanColumnTitle(@RequestHeader("x-user-id") Integer userId, @PathVariable("columnId") Long columnId, @RequestBody UpdateKanbanColumnTitleDto titleDto){
        KanbanColumn column = kanbanColumnService.updateKanbanColumnTitle(userId, columnId, titleDto);
        return new ResponseEntity<>(kanbanColumnMapper.KanbanToDto(column), HttpStatus.OK);
    }

    //Sending {"wipLimit": null} removes the limit. A number that does not fit into a byte is answered with 400
    //by Spring before this method is called
    @PatchMapping("/{columnId}/wipLimit")
    public ResponseEntity<KanbanColumnDisplayDto> updateKanbanColumnWipLimit(@RequestHeader("x-user-id") Integer userId, @PathVariable("columnId") Long columnId, @RequestBody UpdateKanbanColumnWipLimitDto wipLimitDto){
        KanbanColumn column = kanbanColumnService.updateKanbanColumnWipLimit(userId, columnId, wipLimitDto);
        return new ResponseEntity<>(kanbanColumnMapper.KanbanToDto(column), HttpStatus.OK);
    }

    //Called after the user confirms deleting a column. All cards of the column are deleted with it
    @DeleteMapping("/{columnId}")
    public ResponseEntity<Void> deleteKanbanColumn(@RequestHeader("x-user-id") Integer userId, @PathVariable("columnId") Long columnId){
        kanbanColumnService.deleteKanbanColumn(userId, columnId);
        return ResponseEntity.noContent().build();
    }
}
