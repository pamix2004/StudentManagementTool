package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.User;

import java.util.List;
import java.util.Optional;

@Repository
public interface KanbanRepository extends JpaRepository<Kanban,Integer> {
    public Optional<Kanban> findById(int id);
    List<Kanban> findByUserId(Long userId);
    List<Kanban> findByUser(User user);

    Optional<Kanban> findByUserAndTitle(User user, String title);

    boolean existsByUserAndTitle(User user, String title);

    boolean existsByIdAndUser(int id, User user);
    Optional<Kanban> findByIdAndUser(int id, User user);

    boolean existsByUserAndTitleAndIdNot(User user, String title, int id);
}
