package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.AnswerFlashcardDto;
import pawel.michon.timeManagement.core_service.dto.CreateFlashcardDto;
import pawel.michon.timeManagement.core_service.dto.UpdateFlashcardDto;
import pawel.michon.timeManagement.core_service.entity.Deck;
import pawel.michon.timeManagement.core_service.entity.Flashcard;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.DeckRepository;
import pawel.michon.timeManagement.core_service.repository.FlashcardRepository;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.util.List;

@Service
public class FlashcardService {
    @Autowired
    UserUtility userUtility;
    @Autowired
    DeckRepository deckRepository;
    @Autowired
    FlashcardRepository flashcardRepository;

    //Front and back are TEXT columns (65535 bytes). 10000 characters fit even when every character takes 4 bytes
    private static final int MAX_SIDE_LENGTH = 10000;

    @Transactional(readOnly = true)
    public List<Flashcard> getFlashcards(int userId, Long deckId) {
        User user = userUtility.getUserOrThrow(userId);
        //Checked first, so a missing deck gives 404 instead of an empty list
        getDeckOrThrow(deckId, user.getId());
        return flashcardRepository.findByDeck_IdAndDeck_User_IdOrderByIdAsc(deckId, user.getId());
    }

    @Transactional
    public Flashcard createFlashcard(int userId, Long deckId, CreateFlashcardDto flashcardDto) {
        if (flashcardDto == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Flashcard is missing");
        }
        String front = validateSide(flashcardDto.front(), "Front");
        String back = validateSide(flashcardDto.back(), "Back");

        User user = userUtility.getUserOrThrow(userId);
        Deck deck = getDeckOrThrow(deckId, user.getId());
        return flashcardRepository.save(new Flashcard(front, back, deck));
    }

    /**
     * Replaces the front and back of a flashcard. The answer counters stay as they are.
     * */
    @Transactional
    public Flashcard updateFlashcard(int userId, Long deckId, Long flashcardId, UpdateFlashcardDto flashcardDto) {
        if (flashcardDto == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Flashcard is missing");
        }
        String front = validateSide(flashcardDto.front(), "Front");
        String back = validateSide(flashcardDto.back(), "Back");

        User user = userUtility.getUserOrThrow(userId);
        Flashcard flashcard = getFlashcardOrThrow(flashcardId, deckId, user.getId());

        flashcard.setFront(front);
        flashcard.setBack(back);
        return flashcardRepository.save(flashcard);
    }

    /**
     * Saves one answer given while learning: increases correctAnswers or incorrectAnswers by 1.
     * Returns the flashcard with the new counters.
     * */
    @Transactional
    public Flashcard answerFlashcard(int userId, Long deckId, Long flashcardId, AnswerFlashcardDto answerDto) {
        if (answerDto == null || answerDto.correct() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Field 'correct' is missing");
        }

        User user = userUtility.getUserOrThrow(userId);
        //Checks that the flashcard exists and belongs to the user before anything is changed
        getFlashcardOrThrow(flashcardId, deckId, user.getId());

        if (answerDto.correct()) {
            flashcardRepository.incrementCorrectAnswers(flashcardId);
        } else {
            flashcardRepository.incrementIncorrectAnswers(flashcardId);
        }
        //Loaded again, so the returned counters are the ones now stored in the database
        return getFlashcardOrThrow(flashcardId, deckId, user.getId());
    }

    /**
     * Deletes one flashcard from a deck. The deck and its other flashcards stay.
     * */
    @Transactional
    public void deleteFlashcard(int userId, Long deckId, Long flashcardId) {
        User user = userUtility.getUserOrThrow(userId);
        Flashcard flashcard = getFlashcardOrThrow(flashcardId, deckId, user.getId());
        flashcardRepository.delete(flashcard);
    }

    //The same 404 for a missing flashcard, a flashcard of another deck and someone else's flashcard
    private Flashcard getFlashcardOrThrow(Long flashcardId, Long deckId, int userId) {
        return flashcardRepository.findByIdAndDeck_IdAndDeck_User_Id(flashcardId, deckId, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Flashcard not found or you don't have access to it"));
    }

    private Deck getDeckOrThrow(Long deckId, int userId) {
        return deckRepository.findByIdAndUserId(deckId, userId).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Deck not found or you don't have access to it"));
    }

    //Returns the trimmed text of one side of the card, sideName is used in the error message
    private String validateSide(String text, String sideName) {
        if (text == null || text.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, sideName + " of the flashcard must not be empty");
        }
        String trimmed = text.trim();
        if (trimmed.length() > MAX_SIDE_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    sideName + " of the flashcard must be at most " + MAX_SIDE_LENGTH + " characters long");
        }
        return trimmed;
    }
}
