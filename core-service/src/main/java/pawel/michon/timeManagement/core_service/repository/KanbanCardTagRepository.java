package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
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

    //For every tag of the user that is attached to at least one not archived kanban card: how many of them it is attached to
    @Query("select kt.tag.id as tagId, count(kt) as usageCount from KanbanCardTag kt " +
            "where kt.tag.user.id = :userId and kt.kanbanCard.archived = false group by kt.tag.id")
    List<TagUsageCount> countUsagesPerTag(@Param("userId") int userId);
}
