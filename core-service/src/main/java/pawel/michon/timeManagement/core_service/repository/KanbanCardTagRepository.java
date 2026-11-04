package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pawel.michon.timeManagement.core_service.entity.KanbanCardTag;
import pawel.michon.timeManagement.core_service.entity.KanbanCardTagId;

import java.util.List;

public interface KanbanCardTagRepository extends JpaRepository<KanbanCardTag, KanbanCardTagId> {
    List<KanbanCardTag> findByKanbanCardId(Long kanbanCardId);
    List<KanbanCardTag> findByTagId(Long tagId);
    boolean existsByKanbanCardIdAndTagId(Long kanbanCardId, Long tagId);
    //Derived delete queries must run inside a transaction - call them from a @Transactional service method
    void deleteByKanbanCardIdAndTagId(Long kanbanCardId, Long tagId);
    void deleteByKanbanCardId(Long kanbanCardId);
}
