package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import pawel.michon.timeManagement.core_service.entity.Note;
import pawel.michon.timeManagement.core_service.entity.User;

import java.util.List;

public interface NoteRepository extends JpaRepository<Note,Long> {
    boolean existsByUserAndPosition(User user, String position);
    List<Note> findByUser(User user);
}
