package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import pawel.michon.timeManagement.core_service.entity.Note;
import pawel.michon.timeManagement.core_service.entity.User;

import java.util.List;
import java.util.Optional;

public interface NoteRepository extends JpaRepository<Note,Long> {
    boolean existsByUserAndPosition(User user, String position);
    //Same check, but ignores the note that is being moved
    boolean existsByUserAndPositionAndIdNot(User user, String position, Long id);

    //Tags are loaded in the same query, otherwise the mapper would run one extra query per note
    @EntityGraph(attributePaths = {"noteTags", "noteTags.tag"})
    List<Note> findByUser(User user);

    //@EntityGraph also loads the tags of the note, the mapper needs them for the DTO
    @EntityGraph(attributePaths = {"noteTags", "noteTags.tag"})
    Optional<Note> findByIdAndUser(Long id, User user);
}
