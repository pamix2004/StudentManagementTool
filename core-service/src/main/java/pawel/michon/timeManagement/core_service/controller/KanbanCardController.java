package pawel.michon.timeManagement.core_service.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pawel.michon.timeManagement.core_service.dto.AddKanbanCardDto;
import pawel.michon.timeManagement.core_service.dto.KanbanCardDisplayDto;
import pawel.michon.timeManagement.core_service.dto.MoveKanbanCardDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanCardDeadlineDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanCardDescriptionDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanCardPriorityDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanCardTitleDto;
import pawel.michon.timeManagement.core_service.entity.KanbanCard;
import pawel.michon.timeManagement.core_service.mapper.KanbanCardMapper;
import pawel.michon.timeManagement.core_service.service.KanbanCardService;

import java.util.List;

@RestController
@RequestMapping("/core-service/kanbanCard")
public class KanbanCardController {

    @Autowired
    KanbanCardService kanbanCardService;

    @Autowired
    KanbanCardMapper kanbanCardMapper;

    @GetMapping("/board/{kanbanBoardId}")
    public ResponseEntity<List<KanbanCardDisplayDto>> getKanbanCards(@RequestHeader("x-user-id") Integer userId, @PathVariable("kanbanBoardId") Integer kanbanBoardId){
        List<KanbanCard> cards = kanbanCardService.getKanbanCards(userId, kanbanBoardId);
        return new ResponseEntity<>(cards.stream().map(kanbanCardMapper::toDto).toList(), HttpStatus.OK);
    }

    //The archive of a board, the most recently archived cards first. Loaded only when the user opens the archive
    @GetMapping("/board/{kanbanBoardId}/archived")
    public ResponseEntity<List<KanbanCardDisplayDto>> getArchivedKanbanCards(@RequestHeader("x-user-id") Integer userId, @PathVariable("kanbanBoardId") Integer kanbanBoardId){
        List<KanbanCard> cards = kanbanCardService.getArchivedKanbanCards(userId, kanbanBoardId);
        return new ResponseEntity<>(cards.stream().map(kanbanCardMapper::toDto).toList(), HttpStatus.OK);
    }

    @PostMapping()
    public ResponseEntity<KanbanCardDisplayDto> addKanbanCard(@RequestHeader("x-user-id") Integer userId, @RequestBody AddKanbanCardDto cardDto){
        KanbanCard card = kanbanCardService.addKanbanCard(userId, cardDto);
        return new ResponseEntity<>(kanbanCardMapper.toDto(card), HttpStatus.CREATED);
    }

    @PostMapping("/{cardId}/move")
    public ResponseEntity<KanbanCardDisplayDto> moveKanbanCard(@RequestHeader("x-user-id") Integer userId, @PathVariable("cardId") Long cardId, @RequestBody MoveKanbanCardDto moveDto){
        KanbanCard card = kanbanCardService.moveKanbanCard(userId, cardId, moveDto);
        return new ResponseEntity<>(kanbanCardMapper.toDto(card), HttpStatus.OK);
    }

    //Takes the card off the board and unlinks it from its column. Returns the archived card (kanbanColumnId and position are null)
    @PostMapping("/{cardId}/archive")
    public ResponseEntity<KanbanCardDisplayDto> archiveKanbanCard(@RequestHeader("x-user-id") Integer userId, @PathVariable("cardId") Long cardId){
        KanbanCard card = kanbanCardService.archiveKanbanCard(userId, cardId);
        return new ResponseEntity<>(kanbanCardMapper.toDto(card), HttpStatus.OK);
    }

    //Puts an archived card back into a column of its board. Same body as /move: { "kanbanColumnId": 3, "position": "a5" }
    @PostMapping("/{cardId}/restore")
    public ResponseEntity<KanbanCardDisplayDto> restoreKanbanCard(@RequestHeader("x-user-id") Integer userId, @PathVariable("cardId") Long cardId, @RequestBody MoveKanbanCardDto restoreDto){
        KanbanCard card = kanbanCardService.restoreKanbanCard(userId, cardId, restoreDto);
        return new ResponseEntity<>(kanbanCardMapper.toDto(card), HttpStatus.OK);
    }

    @PatchMapping("/{cardId}/title")
    public ResponseEntity<KanbanCardDisplayDto> updateKanbanCardTitle(@RequestHeader("x-user-id") Integer userId, @PathVariable("cardId") Long cardId, @RequestBody UpdateKanbanCardTitleDto titleDto){
        KanbanCard card = kanbanCardService.updateKanbanCardTitle(userId, cardId, titleDto);
        return new ResponseEntity<>(kanbanCardMapper.toDto(card), HttpStatus.OK);
    }

    @PatchMapping("/{cardId}/description")
    public ResponseEntity<KanbanCardDisplayDto> updateKanbanCardDescription(@RequestHeader("x-user-id") Integer userId, @PathVariable("cardId") Long cardId, @RequestBody UpdateKanbanCardDescriptionDto descriptionDto){
        KanbanCard card = kanbanCardService.updateKanbanCardDescription(userId, cardId, descriptionDto);
        return new ResponseEntity<>(kanbanCardMapper.toDto(card), HttpStatus.OK);
    }

    //Sending {"priority": null} removes the priority. A value other than low/medium/high cannot be read
    //into the enum, Spring answers that with 400 before this method is called
    @PatchMapping("/{cardId}/priority")
    public ResponseEntity<KanbanCardDisplayDto> updateKanbanCardPriority(@RequestHeader("x-user-id") Integer userId, @PathVariable("cardId") Long cardId, @RequestBody UpdateKanbanCardPriorityDto priorityDto){
        KanbanCard card = kanbanCardService.updateKanbanCardPriority(userId, cardId, priorityDto);
        return new ResponseEntity<>(kanbanCardMapper.toDto(card), HttpStatus.OK);
    }

    //Sending {"deadline": null} removes the deadline. A date Jackson cannot read into LocalDateTime
    //(expected e.g. "2026-11-05T18:00:00") is answered with 400 by Spring before this method is called
    @PatchMapping("/{cardId}/deadline")
    public ResponseEntity<KanbanCardDisplayDto> updateKanbanCardDeadline(@RequestHeader("x-user-id") Integer userId, @PathVariable("cardId") Long cardId, @RequestBody UpdateKanbanCardDeadlineDto deadlineDto){
        KanbanCard card = kanbanCardService.updateKanbanCardDeadline(userId, cardId, deadlineDto);
        return new ResponseEntity<>(kanbanCardMapper.toDto(card), HttpStatus.OK);
    }

    //Called from the card details dialog after the user confirms. Deletes the card for good, not the same as archiving it
    @DeleteMapping("/{cardId}")
    public ResponseEntity<Void> deleteKanbanCard(@RequestHeader("x-user-id") Integer userId, @PathVariable("cardId") Long cardId){
        kanbanCardService.deleteKanbanCard(userId, cardId);
        return ResponseEntity.noContent().build();
    }

    //Called when the user picks one of their tags in the card details dialog. Returns the card with its new list of tags
    //PUT because calling it again with the same tag changes nothing
    @PutMapping("/{cardId}/tags/{tagId}")
    public ResponseEntity<KanbanCardDisplayDto> addTagToKanbanCard(@RequestHeader("x-user-id") Integer userId, @PathVariable("cardId") Long cardId, @PathVariable("tagId") Long tagId){
        KanbanCard card = kanbanCardService.addTagToCard(userId, cardId, tagId);
        return new ResponseEntity<>(kanbanCardMapper.toDto(card), HttpStatus.OK);
    }

    //Called when the user clicks "x" on a tag of the card. Only removes the tag from this card, the tag itself is kept
    @DeleteMapping("/{cardId}/tags/{tagId}")
    public ResponseEntity<KanbanCardDisplayDto> removeTagFromKanbanCard(@RequestHeader("x-user-id") Integer userId, @PathVariable("cardId") Long cardId, @PathVariable("tagId") Long tagId){
        KanbanCard card = kanbanCardService.removeTagFromCard(userId, cardId, tagId);
        return new ResponseEntity<>(kanbanCardMapper.toDto(card), HttpStatus.OK);
    }
}
