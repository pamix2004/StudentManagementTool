package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pawel.michon.timeManagement.core_service.entity.Flashcard;

import java.util.List;
import java.util.Optional;

@Repository
public interface FlashcardRepository extends JpaRepository<Flashcard, Long> {

    //All flashcards of a deck, only if the deck belongs to the user. Oldest first, so the list keeps a stable order
    List<Flashcard> findByDeck_IdAndDeck_User_IdOrderByIdAsc(Long deckId, int userId);

    //Finds the flashcard only if it is in the given deck and the deck belongs to the user,
    //used before changing or deleting a flashcard
    Optional<Flashcard> findByIdAndDeck_IdAndDeck_User_Id(Long id, Long deckId, int userId);

    //All flashcards of all decks of the user, used by the statistics. The deck is loaded in the same query
    @EntityGraph(attributePaths = {"deck"})
    List<Flashcard> findByDeck_User_IdOrderByIdAsc(int userId);
}
