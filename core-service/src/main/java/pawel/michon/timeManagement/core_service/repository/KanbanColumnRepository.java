package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.KanbanColumn;

import java.util.List;
import java.util.Optional;

@Repository
public interface KanbanColumnRepository extends JpaRepository<KanbanColumn,Long> {
    /** Finds the column with the highest position for a specific Kanban board ID **/
    Optional<KanbanColumn> findFirstByKanbanIdOrderByPositionDesc(Integer kanbanId);

    List<KanbanColumn> findByKanban(Kanban kanban);
}
