package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

@Entity
@Getter
@Setter
@Table(name = "pomodoro_timers")
public class PomodoroTimer {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    //user_id is UNIQUE in the database, so every user has at most one timer
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "kind", nullable = false)
    private PomodoroTimerKind kind;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private PomodoroTimerStatus status;

    //Hibernate maps Instant to a MySQL TIMESTAMP column by default, but the column is DATETIME(6),
    //so the type is set explicitly to pass ddl-auto=validate
    @JdbcTypeCode(SqlTypes.TIMESTAMP)
    @Column(name = "expires_at", nullable = true)
    private Instant expiresAt;

    //Time left when the timer was paused
    @Column(name = "remaining_ms", nullable = true)
    private Long remainingMs;
}
