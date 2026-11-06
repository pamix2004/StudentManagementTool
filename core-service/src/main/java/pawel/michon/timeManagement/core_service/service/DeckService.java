package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.CreateDeckDto;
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
        return deckRepository.findByIdAndUserId(deckId, user.getId()).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Deck not found or you don't have access to it"));
    }

    @Transactional
    public Deck createDeck(int userId, CreateDeckDto deckDto) {
        if (deckDto == null || deckDto.title() == null || deckDto.title().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Deck title must not be empty");
        }
        String title = deckDto.title().trim();
        if (title.length() > MAX_TITLE_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Deck title must be at most " + MAX_TITLE_LENGTH + " characters long");
        }

        User user = userUtility.getUserOrThrow(userId);
        return deckRepository.save(new Deck(title, user));
    }
}
