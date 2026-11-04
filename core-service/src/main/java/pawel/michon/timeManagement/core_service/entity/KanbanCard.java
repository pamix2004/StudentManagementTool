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

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "kanban_column", nullable = false)
    private KanbanColumn kanbanColumn;

    @Column(name = "description", columnDefinition = "TEXT", nullable = true)
    private String description;

    @Column(name = "archived", nullable = false)
    private boolean archived = false;

    @Column(name = "position", length = 255, nullable = false)
    private String position;

    //Rows of kanban_cards_tags that point to this card. mappedBy means KanbanCardTag owns the relation,
    //so this list does not add any column to kanban_cards
    @OneToMany(mappedBy = "kanbanCard", cascade = CascadeType.REMOVE)
    private List<KanbanCardTag> cardTags = new ArrayList<>();
}
