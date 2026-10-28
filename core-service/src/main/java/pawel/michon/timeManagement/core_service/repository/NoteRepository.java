package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pawel.michon.timeManagement.core_service.entity.Note;
import pawel.michon.timeManagement.core_service.entity.User;

import java.util.List;
import java.util.Optional;

public interface NoteRepository extends JpaRepository<Note,Long> {
    boolean existsByUserAndPosition(User user, String position);
    //Same check, but ignores the note that is being moved
    boolean existsByUserAndPositionAndIdNot(User user, String position, Long id);
    List<Note> findByUser(User user);
    Optional<Note> findByIdAndUser(Long id, User user);
}
