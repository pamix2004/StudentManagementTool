package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
@Table(name = "kanban_cards_tags")
public class KanbanCardTag {
    @EmbeddedId
    private KanbanCardTagId id = new KanbanCardTagId();

    //@MapsId fills the matching field of the embedded id from the related entity's id
    @MapsId("kanbanCardId")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "kanban_card_id", nullable = false)
    private KanbanCard kanbanCard;

    @MapsId("tagId")
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tag_id", nullable = false)
    private Tag tag;

    public KanbanCardTag() {
    }

    public KanbanCardTag(KanbanCard kanbanCard, Tag tag) {
        this.kanbanCard = kanbanCard;
        this.tag = tag;
        this.id = new KanbanCardTagId(kanbanCard.getId(), tag.getId());
    }
}
