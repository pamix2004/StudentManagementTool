package pawel.michon.timeManagement.core_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import pawel.michon.timeManagement.core_service.entity.ExpoPushToken;

import java.util.List;

public interface ExpoPushTokenRepository extends JpaRepository<ExpoPushToken, String> {

    //Inserts the token, or moves it to this user when another user had it (someone else logged in on the same phone).
    //One statement, so two parallel registrations of the same new token cannot both try to insert it
    @Modifying
    @Query(value = "INSERT INTO expo_token_table (user_id, expo_push_token) VALUES (:userId, :token) "
            + "ON DUPLICATE KEY UPDATE user_id = :userId", nativeQuery = true)
    void upsert(@Param("userId") Integer userId, @Param("token") String token);

    List<ExpoPushToken> findByUserId(Integer userId);

    //Checks the user too, so nobody can remove the token of another user's device. Returns the number of deleted rows
    @Modifying
    @Query("DELETE FROM ExpoPushToken t WHERE t.expoPushToken = :token AND t.userId = :userId")
    int deleteByTokenAndUserId(@Param("token") String token, @Param("userId") Integer userId);

    @Modifying
    @Query("DELETE FROM ExpoPushToken t WHERE t.expoPushToken = :token")
    int deleteByToken(@Param("token") String token);
}
