package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@Setter
@Table(name = "calendar_events")
public class CalendarEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "title", length = 255, nullable = false)
    private String title;

    @Column(name = "description", columnDefinition = "TEXT", nullable = true)
    private String description;

    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;

    //Database has a CHECK constraint: end_time >= start_time
    @Column(name = "end_time", nullable = false)
    private LocalDateTime endTime;

    @Column(name = "all_day", nullable = false)
    private boolean allDay = false;

    //Rows of calendar_events_tags that point to this event. mappedBy means CalendarEventTag owns the relation,
    //so this list does not add any column to calendar_events
    @OneToMany(mappedBy = "calendarEvent")
    private List<CalendarEventTag> eventTags = new ArrayList<>();
}
