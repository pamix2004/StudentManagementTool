package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.KanbanColumn;
import pawel.michon.timeManagement.core_service.entity.User;

import java.util.List;
import java.util.Optional;

@Repository
public interface KanbanColumnRepository extends JpaRepository<KanbanColumn,Long> {
    List<KanbanColumn> findByKanban(Kanban kanban);

    long countByKanban(Kanban kanban);

    boolean existsByKanbanAndPosition(Kanban kanban, String position);
    //Same check, but ignores the column that is being moved
    boolean existsByKanbanAndPositionAndIdNot(Kanban kanban, String position, Long id);

    //Finds the column only if the board it belongs to is owned by the given user
    Optional<KanbanColumn> findByIdAndKanbanUser(Long id, User user);

    //All columns of all boards of the user, used by the statistics. The board is loaded in the same query
    @EntityGraph(attributePaths = {"kanban"})
    List<KanbanColumn> findByKanbanUser(User user);
}
