package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "notes")
@Getter
@Setter
public class Note {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "body")
    private String body;
    @Column(name = "position")
    private String position;
    @Column(name="title")
    private String title;



    @JoinColumn(name = "user_id")
    @ManyToOne(fetch = FetchType.LAZY)
    private User user;

    //Rows of notes_tags that point to this note. mappedBy means NoteTag owns the relation,
    //so this list does not add any column to notes
    @OneToMany(mappedBy = "note", cascade = CascadeType.REMOVE)
    private List<NoteTag> noteTags = new ArrayList<>();
}
