package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "decks")
@Getter
@Setter
public class Deck {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "title", nullable = false)
    private String title;

    @JoinColumn(name = "user_id", nullable = false)
    @ManyToOne(fetch = FetchType.LAZY)
    private User user;

    //Flashcards in this deck. Removing the deck through JPA removes its flashcards first
    @OneToMany(mappedBy = "deck", cascade = CascadeType.REMOVE)
    private List<Flashcard> flashcards = new ArrayList<>();

    public Deck() {
    }

    public Deck(String title, User user) {
        this.title = title;
        this.user = user;
    }
}
