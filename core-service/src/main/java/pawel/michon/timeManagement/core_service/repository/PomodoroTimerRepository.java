package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import pawel.michon.timeManagement.core_service.entity.PomodoroTimer;

import java.util.Optional;

@Repository
public interface PomodoroTimerRepository extends JpaRepository<PomodoroTimer, Long> {

    //Empty when the user has not started a timer yet
    Optional<PomodoroTimer> findByUserId(Integer userId);
}
