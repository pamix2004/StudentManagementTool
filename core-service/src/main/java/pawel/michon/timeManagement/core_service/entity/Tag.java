package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.*;
import pawel.michon.timeManagement.core_service.entity.User;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "tags")
public class Tag {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    public Tag() {
    }

    public Tag(String name, User user) {
        this.name = name;
        this.user = user;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    //Rows of calendar_events_tags that use this tag. Removing the tag through JPA removes these rows first
    @OneToMany(mappedBy = "tag", cascade = CascadeType.REMOVE)
    private List<CalendarEventTag> eventTags = new ArrayList<>();

    //Rows of kanban_cards_tags that use this tag. Removing the tag through JPA removes these rows first
    @OneToMany(mappedBy = "tag", cascade = CascadeType.REMOVE)
    private List<KanbanCardTag> kanbanCardTags = new ArrayList<>();

    //Rows of notes_tags that use this tag. Removing the tag through JPA removes these rows first
    @OneToMany(mappedBy = "tag", cascade = CascadeType.REMOVE)
    private List<NoteTag> noteTags = new ArrayList<>();


    @Override
    public String toString() {
        return "Tag{id=" + id + ", name='" + name + "'}";
    }
}