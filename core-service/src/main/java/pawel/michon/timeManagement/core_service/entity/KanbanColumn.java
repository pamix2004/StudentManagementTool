package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Getter
@Setter
@Table(name="kanban_columns")
public class KanbanColumn {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "title",unique = false,length = 255,nullable = false)
    private String title;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "kanban_board_id",nullable = false)
    private Kanban kanban;

    @Column(name = "position",length = 255,nullable = false)
    private String position;

    @Column(name = "wip_limit",nullable = true)
    private Byte wipLimit;



}
