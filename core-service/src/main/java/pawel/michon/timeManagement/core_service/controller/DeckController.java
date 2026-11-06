package pawel.michon.timeManagement.core_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pawel.michon.timeManagement.core_service.dto.CreateDeckDto;
import pawel.michon.timeManagement.core_service.dto.DeckDto;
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

    //Called when the user creates a deck. Returns the created deck, so the client gets its id
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<DeckDto> createDeck(@RequestHeader("x-user-id") Integer userId,
                                              @RequestBody CreateDeckDto deckDto) {
        Deck deck = deckService.createDeck(userId, deckDto);
        return new ResponseEntity<>(deckMapper.toDto(deck), HttpStatus.CREATED);
    }
}
