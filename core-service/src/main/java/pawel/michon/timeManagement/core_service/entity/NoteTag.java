package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
@Table(name = "notes_tags")
public class NoteTag {
    @EmbeddedId
    private NoteTagId id = new NoteTagId();

    //@MapsId fills the matching field of the embedded id from the related entity's id
    @MapsId("noteId")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "note_id", nullable = false)
    private Note note;

    @MapsId("tagId")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tag_id", nullable = false)
    private Tag tag;

    public NoteTag() {
    }

    public NoteTag(Note note, Tag tag) {
        this.note = note;
        this.tag = tag;
        this.id = new NoteTagId(note.getId(), tag.getId());
    }
}
