package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
@Table(name = "calendar_events_tags")
public class CalendarEventTag {
    @EmbeddedId
    private CalendarEventTagId id = new CalendarEventTagId();

    //@MapsId fills the matching field of the embedded id from the related entity's id
    @MapsId("calendarEventId")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "calendar_event_id", nullable = false)
    private CalendarEvent calendarEvent;

    @MapsId("tagId")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tag_id", nullable = false)
    private Tag tag;

    public CalendarEventTag() {
    }

    public CalendarEventTag(CalendarEvent calendarEvent, Tag tag) {
        this.calendarEvent = calendarEvent;
        this.tag = tag;
        this.id = new CalendarEventTagId(calendarEvent.getId(), tag.getId());
    }
}
