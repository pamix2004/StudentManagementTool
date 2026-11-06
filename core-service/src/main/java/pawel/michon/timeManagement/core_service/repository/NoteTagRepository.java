package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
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
}
