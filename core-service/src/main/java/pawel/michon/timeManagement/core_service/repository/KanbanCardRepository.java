package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.KanbanCard;
import pawel.michon.timeManagement.core_service.entity.KanbanColumn;
import pawel.michon.timeManagement.core_service.entity.User;

import java.util.List;
import java.util.Optional;

@Repository
public interface KanbanCardRepository extends JpaRepository<KanbanCard, Long> {
    //Archived cards have no column, so these only return the cards that are on the board
    List<KanbanCard> findByKanbanColumn(KanbanColumn kanbanColumn);

    List<KanbanCard> findByKanbanColumnAndArchivedFalse(KanbanColumn kanbanColumn);

    //All not archived cards of a whole board
    //Tags are loaded in the same query, otherwise the mapper would run one extra query per card
    @EntityGraph(attributePaths = {"cardTags", "cardTags.tag"})
    List<KanbanCard> findByKanbanAndArchivedFalse(Kanban kanban);

    //The archive of a board, the most recently archived cards first. Tags are loaded like above
    @EntityGraph(attributePaths = {"cardTags", "cardTags.tag"})
    List<KanbanCard> findByKanbanAndArchivedTrueOrderByArchivedAtDesc(Kanban kanban);

    //All cards of a whole board, archived ones too. Used when the board is deleted
    List<KanbanCard> findByKanban(Kanban kanban);

    long countByKanbanColumn(KanbanColumn kanbanColumn);

    //Archived cards have no column and no position, so they never block a position in a column
    boolean existsByKanbanColumnAndPosition(KanbanColumn kanbanColumn, String position);
    //Same check, but ignores the card that is being moved
    boolean existsByKanbanColumnAndPositionAndIdNot(KanbanColumn kanbanColumn, String position, Long id);

    //Finds the card only if its board is owned by the given user. Goes through card -> board (not through the column),
    //so archived cards, which have no column, are found too
    //@EntityGraph also loads the tags of the card, the mapper needs them for the DTO
    @EntityGraph(attributePaths = {"cardTags", "cardTags.tag"})
    Optional<KanbanCard> findByIdAndKanbanUser(Long id, User user);

    //All not archived cards of all boards of the user, used by the statistics. Column and board are loaded in the same query
    @EntityGraph(attributePaths = {"kanbanColumn", "kanbanColumn.kanban"})
    List<KanbanCard> findByKanbanUserAndArchivedFalse(User user);
}
