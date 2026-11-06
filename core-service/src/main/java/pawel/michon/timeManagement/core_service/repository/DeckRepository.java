package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pawel.michon.timeManagement.core_service.entity.Deck;

import java.util.List;
import java.util.Optional;

@Repository
public interface DeckRepository extends JpaRepository<Deck, Long> {

    //Oldest deck first, so the list keeps a stable order
    List<Deck> findByUserIdOrderByIdAsc(int userId);

    //Finds the deck only if it belongs to the user, used before changing or deleting a deck
    Optional<Deck> findByIdAndUserId(Long id, int userId);
}
