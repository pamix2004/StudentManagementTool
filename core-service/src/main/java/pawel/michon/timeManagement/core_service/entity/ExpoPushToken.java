package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/**
 * Expo push token of one installation of the Android app. The token is the primary key, so one device
 * belongs to one user at a time, while one user can have many devices.
 * */
@Entity
@Getter
@Setter
@Table(name = "expo_token_table")
public class ExpoPushToken {
    @Id
    @Column(name = "expo_push_token", length = 255, nullable = false)
    private String expoPushToken;

    //Plain id instead of a User relation, the token is only ever looked up by the id from the X-User-Id header
    @Column(name = "user_id", nullable = false)
    private Integer userId;
}
