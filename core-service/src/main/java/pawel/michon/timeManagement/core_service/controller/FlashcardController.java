package pawel.michon.timeManagement.core_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pawel.michon.timeManagement.core_service.dto.AnswerFlashcardDto;
import pawel.michon.timeManagement.core_service.dto.CreateFlashcardDto;
import pawel.michon.timeManagement.core_service.dto.FlashcardDto;
import pawel.michon.timeManagement.core_service.dto.UpdateFlashcardDto;
import pawel.michon.timeManagement.core_service.entity.Flashcard;
import pawel.michon.timeManagement.core_service.mapper.FlashcardMapper;
import pawel.michon.timeManagement.core_service.service.FlashcardService;

import java.util.List;

//Flashcards always belong to a deck, so they are reached through the deck's path
@RestController
@RequestMapping("/core-service/deck/{deckId}/flashcards")
public class FlashcardController {

    private final FlashcardService flashcardService;

    private final FlashcardMapper flashcardMapper;

    public FlashcardController(FlashcardService flashcardService, FlashcardMapper flashcardMapper) {
        this.flashcardService = flashcardService;
        this.flashcardMapper = flashcardMapper;
    }

    //Returns all flashcards of the deck, oldest first. 404 if the deck does not belong to the user
    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<List<FlashcardDto>> getFlashcards(@RequestHeader("x-user-id") Integer userId,
                                                            @PathVariable("deckId") Long deckId) {
        List<Flashcard> flashcards = flashcardService.getFlashcards(userId, deckId);
        List<FlashcardDto> flashcardDtoList = flashcards.stream().map(flashcard -> flashcardMapper.toDto(flashcard)).toList();
        return new ResponseEntity<>(flashcardDtoList, HttpStatus.OK);
    }

    //Called when the user adds a flashcard to the deck. Returns the created flashcard, so the client gets its id
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<FlashcardDto> createFlashcard(@RequestHeader("x-user-id") Integer userId,
                                                        @PathVariable("deckId") Long deckId,
                                                        @RequestBody CreateFlashcardDto flashcardDto) {
        Flashcard flashcard = flashcardService.createFlashcard(userId, deckId, flashcardDto);
        return new ResponseEntity<>(flashcardMapper.toDto(flashcard), HttpStatus.CREATED);
    }

    //Called when the user clicks a flashcard and saves the "Edit flashcard" form. Returns the updated flashcard
    @PatchMapping(value = "/{flashcardId}", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<FlashcardDto> updateFlashcard(@RequestHeader("x-user-id") Integer userId,
                                                        @PathVariable("deckId") Long deckId,
                                                        @PathVariable("flashcardId") Long flashcardId,
                                                        @RequestBody UpdateFlashcardDto flashcardDto) {
        Flashcard flashcard = flashcardService.updateFlashcard(userId, deckId, flashcardId, flashcardDto);
        return new ResponseEntity<>(flashcardMapper.toDto(flashcard), HttpStatus.OK);
    }

    //Called after every "Correct" / "Incorrect" click while learning, body: { "correct": true }.
    //Returns the flashcard with the updated answer counters
    @PostMapping(value = "/{flashcardId}/answers", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<FlashcardDto> answerFlashcard(@RequestHeader("x-user-id") Integer userId,
                                                        @PathVariable("deckId") Long deckId,
                                                        @PathVariable("flashcardId") Long flashcardId,
                                                        @RequestBody AnswerFlashcardDto answerDto) {
        Flashcard flashcard = flashcardService.answerFlashcard(userId, deckId, flashcardId, answerDto);
        return new ResponseEntity<>(flashcardMapper.toDto(flashcard), HttpStatus.OK);
    }

    //Called when the user clicks the trash icon on a flashcard and confirms
    @DeleteMapping("/{flashcardId}")
    public ResponseEntity<Void> deleteFlashcard(@RequestHeader("x-user-id") Integer userId,
                                                @PathVariable("deckId") Long deckId,
                                                @PathVariable("flashcardId") Long flashcardId) {
        flashcardService.deleteFlashcard(userId, deckId, flashcardId);
        return ResponseEntity.noContent().build();
    }
}
