package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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

    //The counters are increased in the database itself (one UPDATE statement), so two answers sent at the same
    //moment (e.g. fast clicking, or the web and the phone at once) cannot overwrite each other.
    //clearAutomatically: the flashcard loaded earlier in the transaction is outdated, so it is removed from the cache
    @Modifying(clearAutomatically = true)
    @Query("UPDATE Flashcard f SET f.correctAnswers = f.correctAnswers + 1 WHERE f.id = :id")
    int incrementCorrectAnswers(@Param("id") Long id);

    @Modifying(clearAutomatically = true)
    @Query("UPDATE Flashcard f SET f.incorrectAnswers = f.incorrectAnswers + 1 WHERE f.id = :id")
    int incrementIncorrectAnswers(@Param("id") Long id);
}
