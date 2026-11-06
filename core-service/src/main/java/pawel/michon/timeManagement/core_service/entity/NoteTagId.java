package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.Getter;
import lombok.Setter;

import java.io.Serializable;
import java.util.Objects;

//Composite primary key of notes_tags: (note_id, tag_id)
//JPA requires composite keys to be Serializable and to implement equals/hashCode
@Embeddable
@Getter
@Setter
public class NoteTagId implements Serializable {
    @Column(name = "note_id", nullable = false)
    private Long noteId;

    @Column(name = "tag_id", nullable = false)
    private Long tagId;

    public NoteTagId() {
    }

    public NoteTagId(Long noteId, Long tagId) {
        this.noteId = noteId;
        this.tagId = tagId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof NoteTagId)) {
            return false;
        }
        NoteTagId other = (NoteTagId) o;
        return Objects.equals(noteId, other.noteId) && Objects.equals(tagId, other.tagId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(noteId, tagId);
    }
}
