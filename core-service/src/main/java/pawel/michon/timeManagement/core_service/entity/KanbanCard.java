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
@Table(name = "kanban_cards")
public class KanbanCard {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "title", length = 255, nullable = false)
    private String title;

    @Column(name = "deadline", nullable = true)
    private LocalDateTime deadline;

    @Enumerated(EnumType.STRING)
    @Column(name = "priority", nullable = true)
    private KanbanCardPriority priority;

    //The board the card belongs to. Kept also while the card is archived, so the archive of a board can be listed
    //and deleting the board deletes its archived cards too
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "kanban_board_id", nullable = false)
    private Kanban kanban;

    //null while the card is archived. An archived card is not linked to any column, so deleting a column
    //does not delete the archived cards that were in it
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "kanban_column", nullable = true)
    private KanbanColumn kanbanColumn;

    @Column(name = "description", columnDefinition = "TEXT", nullable = true)
    private String description;

    //true exactly when kanbanColumn and position are null
    @Column(name = "archived", nullable = false)
    private boolean archived = false;

    //When the card was archived, null for cards on the board. The archive shows the newest ones first
    @Column(name = "archived_at", nullable = true)
    private LocalDateTime archivedAt;

    //Fractional index key inside the column, null while the card is archived
    @Column(name = "position", length = 255, nullable = true)
    private String position;

    //Rows of kanban_cards_tags that point to this card. mappedBy means KanbanCardTag owns the relation,
    //so this list does not add any column to kanban_cards
    @OneToMany(mappedBy = "kanbanCard", cascade = CascadeType.REMOVE)
    private List<KanbanCardTag> cardTags = new ArrayList<>();
}
