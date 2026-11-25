package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pawel.michon.timeManagement.core_service.entity.NoteTag;
import pawel.michon.timeManagement.core_service.entity.NoteTagId;

import java.util.List;

public interface NoteTagRepository extends JpaRepository<NoteTag, NoteTagId> {
    List<NoteTag> findByNoteId(Long noteId);
    List<NoteTag> findByTagId(Long tagId);
    boolean existsByNoteIdAndTagId(Long noteId, Long tagId);
    //Derived delete queries must run inside a transaction - call them from a @Transactional service method
    void deleteByNoteIdAndTagId(Long noteId, Long tagId);
    void deleteByNoteId(Long noteId);

    //For every tag of the user that is attached to at least one note: how many of them it is attached to
    @Query("select nt.tag.id as tagId, count(nt) as usageCount from NoteTag nt " +
            "where nt.tag.user.id = :userId group by nt.tag.id")
    List<TagUsageCount> countUsagesPerTag(@Param("userId") int userId);
}
