package pawel.michon.timeManagement.core_service.mapper;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.DeckDto;
import pawel.michon.timeManagement.core_service.entity.Deck;

@Component
public class DeckMapper {
    public DeckDto toDto(Deck deck) {
        return new DeckDto(deck.getId(), deck.getTitle());
    }
}
