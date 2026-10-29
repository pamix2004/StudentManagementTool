package pawel.michon.timeManagement.core_service.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import pawel.michon.timeManagement.core_service.entity.Token;
import pawel.michon.timeManagement.core_service.entity.User;

import java.util.List;
import java.util.Optional;

public interface TokenRepository extends JpaRepository<Token, Long> {
    //SELECT ... FOR UPDATE, so two parallel refreshes with the same token run one after another instead of both rotating it
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Token> findByRefreshToken(String refreshToken);
    List<Token> findByUserAndRevokedFalse(User user);
}
