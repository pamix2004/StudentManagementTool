package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.CreateDeckDto;
import pawel.michon.timeManagement.core_service.dto.UpdateDeckDto;
import pawel.michon.timeManagement.core_service.entity.Deck;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.DeckRepository;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.util.List;

@Service
public class DeckService {
    @Autowired
    UserUtility userUtility;
    @Autowired
    DeckRepository deckRepository;

    //Same as the varchar(255) size of the title column
    private static final int MAX_TITLE_LENGTH = 255;

    @Transactional(readOnly = true)
    public List<Deck> getDecks(int userId) {
        User user = userUtility.getUserOrThrow(userId);
        return deckRepository.findByUserIdOrderByIdAsc(user.getId());
    }

    @Transactional(readOnly = true)
    public Deck getDeck(int userId, Long deckId) {
        User user = userUtility.getUserOrThrow(userId);
        return getDeckOrThrow(deckId, user.getId());
    }

    @Transactional
    public Deck createDeck(int userId, CreateDeckDto deckDto) {
        if (deckDto == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Deck title must not be empty");
        }
        String title = validateTitle(deckDto.title());

        User user = userUtility.getUserOrThrow(userId);
        return deckRepository.save(new Deck(title, user));
    }

    /**
     * Replaces the title of a deck. Its flashcards are not changed.
     * */
    @Transactional
    public Deck updateDeck(int userId, Long deckId, UpdateDeckDto deckDto) {
        if (deckDto == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Deck title must not be empty");
        }
        String title = validateTitle(deckDto.title());

        User user = userUtility.getUserOrThrow(userId);
        Deck deck = getDeckOrThrow(deckId, user.getId());
        deck.setTitle(title);
        return deckRepository.save(deck);
    }

    /**
     * Deletes a deck together with all of its flashcards (CascadeType.REMOVE on Deck.flashcards).
     * */
    @Transactional
    public void deleteDeck(int userId, Long deckId) {
        User user = userUtility.getUserOrThrow(userId);
        Deck deck = getDeckOrThrow(deckId, user.getId());
        deckRepository.delete(deck);
    }

    //The same 404 for a missing deck and someone else's deck, so nobody can find out which ids exist
    private Deck getDeckOrThrow(Long deckId, int userId) {
        return deckRepository.findByIdAndUserId(deckId, userId).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Deck not found or you don't have access to it"));
    }

    //Returns the trimmed title
    private String validateTitle(String title) {
        if (title == null || title.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Deck title must not be empty");
        }
        String trimmed = title.trim();
        if (trimmed.length() > MAX_TITLE_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Deck title must be at most " + MAX_TITLE_LENGTH + " characters long");
        }
        return trimmed;
    }
}
