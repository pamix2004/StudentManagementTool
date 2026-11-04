package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.Getter;
import lombok.Setter;

import java.io.Serializable;
import java.util.Objects;

//Composite primary key of kanban_cards_tags: (kanban_card_id, tag_id)
//JPA requires composite keys to be Serializable and to implement equals/hashCode
@Embeddable
@Getter
@Setter
public class KanbanCardTagId implements Serializable {
    @Column(name = "kanban_card_id", nullable = false)
    private Long kanbanCardId;

    @Column(name = "tag_id", nullable = false)
    private Long tagId;

    public KanbanCardTagId() {
    }

    public KanbanCardTagId(Long kanbanCardId, Long tagId) {
        this.kanbanCardId = kanbanCardId;
        this.tagId = tagId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof KanbanCardTagId)) {
            return false;
        }
        KanbanCardTagId other = (KanbanCardTagId) o;
        return Objects.equals(kanbanCardId, other.kanbanCardId) && Objects.equals(tagId, other.tagId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(kanbanCardId, tagId);
    }
}
