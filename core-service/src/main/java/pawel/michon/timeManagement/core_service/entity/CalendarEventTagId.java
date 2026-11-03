package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.Getter;
import lombok.Setter;

import java.io.Serializable;
import java.util.Objects;

//Composite primary key of calendar_events_tags: (calendar_event_id, tag_id)
//JPA requires composite keys to be Serializable and to implement equals/hashCode
@Embeddable
@Getter
@Setter
public class CalendarEventTagId implements Serializable {
    @Column(name = "calendar_event_id", nullable = false)
    private Long calendarEventId;

    @Column(name = "tag_id", nullable = false)
    private Long tagId;

    public CalendarEventTagId() {
    }

    public CalendarEventTagId(Long calendarEventId, Long tagId) {
        this.calendarEventId = calendarEventId;
        this.tagId = tagId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof CalendarEventTagId)) {
            return false;
        }
        CalendarEventTagId other = (CalendarEventTagId) o;
        return Objects.equals(calendarEventId, other.calendarEventId) && Objects.equals(tagId, other.tagId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(calendarEventId, tagId);
    }
}
