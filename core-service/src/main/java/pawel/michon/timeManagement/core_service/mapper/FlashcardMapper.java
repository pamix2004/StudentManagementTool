package pawel.michon.timeManagement.core_service.mapper;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.FlashcardDto;
import pawel.michon.timeManagement.core_service.entity.Flashcard;

@Component
public class FlashcardMapper {
    public FlashcardDto toDto(Flashcard flashcard) {
        return new FlashcardDto(
                flashcard.getId(),
                flashcard.getFront(),
                flashcard.getBack(),
                flashcard.getCorrectAnswers(),
                flashcard.getIncorrectAnswers(),
                flashcard.getDeck().getId());
    }
}
