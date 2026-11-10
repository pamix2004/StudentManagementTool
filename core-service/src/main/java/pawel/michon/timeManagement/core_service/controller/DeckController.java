package pawel.michon.timeManagement.core_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pawel.michon.timeManagement.core_service.dto.CreateDeckDto;
import pawel.michon.timeManagement.core_service.dto.DeckDto;
import pawel.michon.timeManagement.core_service.dto.UpdateDeckDto;
import pawel.michon.timeManagement.core_service.entity.Deck;
import pawel.michon.timeManagement.core_service.mapper.DeckMapper;
import pawel.michon.timeManagement.core_service.service.DeckService;

import java.util.List;

@RestController
@RequestMapping("/core-service/deck")
public class DeckController {

    private final DeckService deckService;

    private final DeckMapper deckMapper;

    public DeckController(DeckService deckService, DeckMapper deckMapper) {
        this.deckService = deckService;
        this.deckMapper = deckMapper;
    }

    //Returns all flashcard decks of the user, oldest first
    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<List<DeckDto>> getDecks(@RequestHeader("x-user-id") Integer userId) {
        List<Deck> decks = deckService.getDecks(userId);
        List<DeckDto> deckDtoList = decks.stream().map(deck -> deckMapper.toDto(deck)).toList();
        return new ResponseEntity<>(deckDtoList, HttpStatus.OK);
    }

    //Returns one deck of the user, e.g. to show its title above its flashcards. 404 if it does not belong to the user
    @GetMapping(value = "/{deckId}", produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DeckDto> getDeck(@RequestHeader("x-user-id") Integer userId,
                                           @PathVariable("deckId") Long deckId) {
        Deck deck = deckService.getDeck(userId, deckId);
        return new ResponseEntity<>(deckMapper.toDto(deck), HttpStatus.OK);
    }

    //Called when the user creates a deck. Returns the created deck, so the client gets its id
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DeckDto> createDeck(@RequestHeader("x-user-id") Integer userId,
                                              @RequestBody CreateDeckDto deckDto) {
        Deck deck = deckService.createDeck(userId, deckDto);
        return new ResponseEntity<>(deckMapper.toDto(deck), HttpStatus.CREATED);
    }

    //Called when the user renames a deck. Returns the updated deck
    @PatchMapping(value = "/{deckId}", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DeckDto> updateDeck(@RequestHeader("x-user-id") Integer userId,
                                              @PathVariable("deckId") Long deckId,
                                              @RequestBody UpdateDeckDto deckDto) {
        Deck deck = deckService.updateDeck(userId, deckId, deckDto);
        return new ResponseEntity<>(deckMapper.toDto(deck), HttpStatus.OK);
    }

    //Called when the user deletes a deck. Its flashcards are deleted too
    @DeleteMapping("/{deckId}")
    public ResponseEntity<Void> deleteDeck(@RequestHeader("x-user-id") Integer userId,
                                           @PathVariable("deckId") Long deckId) {
        deckService.deleteDeck(userId, deckId);
        return ResponseEntity.noContent().build();
    }
}
