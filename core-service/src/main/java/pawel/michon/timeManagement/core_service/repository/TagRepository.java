package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pawel.michon.timeManagement.core_service.entity.Tag;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface TagRepository extends JpaRepository<Tag, Long> {

    List<Tag> findByUserId(int userId);

    //Only the tags from ids that belong to the user, used to check tags sent with a calendar event
    List<Tag> findByIdInAndUserId(Collection<Long> ids, int userId);

    Optional<Tag> findByNameAndUserId(String name, int userId);

    //Finds the tag only if it belongs to the user, used before changing a tag
    Optional<Tag> findByIdAndUserId(Long id, int userId);

    boolean existsByNameAndUserId(String name, int userId);
}