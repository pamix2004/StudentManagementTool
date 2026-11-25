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
    List<KanbanCard> findByKanbanColumn(KanbanColumn kanbanColumn);

    List<KanbanCard> findByKanbanColumnAndArchivedFalse(KanbanColumn kanbanColumn);

    //All not archived cards of a whole board (card -> column -> board)
    //Tags are loaded in the same query, otherwise the mapper would run one extra query per card
    @EntityGraph(attributePaths = {"cardTags", "cardTags.tag"})
    List<KanbanCard> findByKanbanColumnKanbanAndArchivedFalse(Kanban kanban);

    //All cards of a whole board, archived ones too. Used when the board is deleted
    List<KanbanCard> findByKanbanColumnKanban(Kanban kanban);

    long countByKanbanColumn(KanbanColumn kanbanColumn);

    boolean existsByKanbanColumnAndPosition(KanbanColumn kanbanColumn, String position);
    //Same check, but ignores the card that is being moved
    boolean existsByKanbanColumnAndPositionAndIdNot(KanbanColumn kanbanColumn, String position, Long id);

    //Finds the card only if the board it belongs to (card -> column -> board) is owned by the given user
    //@EntityGraph also loads the tags of the card, the mapper needs them for the DTO
    @EntityGraph(attributePaths = {"cardTags", "cardTags.tag"})
    Optional<KanbanCard> findByIdAndKanbanColumnKanbanUser(Long id, User user);

    //All not archived cards of all boards of the user, used by the statistics. Column and board are loaded in the same query
    @EntityGraph(attributePaths = {"kanbanColumn", "kanbanColumn.kanban"})
    List<KanbanCard> findByKanbanColumnKanbanUserAndArchivedFalse(User user);
}
