package pawel.michon.timeManagement.core_service.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "flashcards")
@Getter
@Setter
public class Flashcard {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "front", nullable = false, columnDefinition = "TEXT")
    private String front;

    @Column(name = "back", nullable = false, columnDefinition = "TEXT")
    private String back;

    //Starts at 0 like the database default, because JPA always sends this value when inserting
    @Column(name = "correct_answers", nullable = false)
    private Integer correctAnswers = 0;

    @Column(name = "incorrect_answers", nullable = false)
    private Integer incorrectAnswers = 0;

    @JoinColumn(name = "deck_id", nullable = false)
    @ManyToOne(fetch = FetchType.LAZY)
    private Deck deck;

    public Flashcard() {
    }

    public Flashcard(String front, String back, Deck deck) {
        this.front = front;
        this.back = back;
        this.deck = deck;
    }
}
