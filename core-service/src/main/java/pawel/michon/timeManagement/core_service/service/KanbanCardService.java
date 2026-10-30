package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.AddKanbanCardDto;
import pawel.michon.timeManagement.core_service.dto.MoveKanbanCardDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanCardDescriptionDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanCardTitleDto;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.KanbanCard;
import pawel.michon.timeManagement.core_service.entity.KanbanColumn;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.KanbanCardRepository;
import pawel.michon.timeManagement.core_service.repository.KanbanColumnRepository;
import pawel.michon.timeManagement.core_service.util.FractionalIndexUtils;
import pawel.michon.timeManagement.core_service.util.KanbanUtility;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.util.List;

@Service
public class KanbanCardService {

    @Autowired
    KanbanCardRepository kanbanCardRepository;

    @Autowired
    KanbanColumnRepository kanbanColumnRepository;

    @Autowired
    UserUtility userUtility;

    @Autowired
    KanbanUtility kanbanUtility;

    //Same as the varchar(255) size of the position column
    private static final int MAX_POSITION_LENGTH = 255;
    //Same as the varchar(255) size of the title column
    private static final int MAX_TITLE_LENGTH = 255;
    //Same as the size of the TEXT description column
    private static final int MAX_DESCRIPTION_LENGTH = 65535;

    /**
     * Returns all not archived cards of a board. The order is not guaranteed, the client sorts them by position.
     * */
    @Transactional(readOnly = true)
    public List<KanbanCard> getKanbanCards(Integer userId, int kanbanBoardId){
        User user = userUtility.getUserOrThrow(userId);

        //Throws 404 if the board doesn't exist or belongs to someone else
        Kanban kanban = kanbanUtility.getOwnedKanbanOrThrow(kanbanBoardId, user);

        return kanbanCardRepository.findByKanbanColumnKanbanAndArchivedFalse(kanban);
    }

    /**
     * Adds a card to a column. Deadline, priority and description are optional.
     * The WIP limit is not checked here, going over it is allowed and only highlighted on the board.
     * */
    @Transactional
    public KanbanCard addKanbanCard(Integer userId, AddKanbanCardDto cardDto){
        if(cardDto.kanbanColumnId()==null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kanban column must be specified");

        User user = userUtility.getUserOrThrow(userId);

        checkTitleIsValid(cardDto.title());
        checkDescriptionIsValid(cardDto.description());
        checkPositionIsValid(cardDto.position());

        //The same 404 for a missing column and someone else's column, so nobody can probe ids of other users
        KanbanColumn column = kanbanColumnRepository.findByIdAndKanbanUser(cardDto.kanbanColumnId(), user).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Kanban column not found or you don't have access to it"));

        if(kanbanCardRepository.existsByKanbanColumnAndPosition(column, cardDto.position()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Another card in this column already has this position");

        KanbanCard card = new KanbanCard();
        card.setTitle(cardDto.title().trim());
        card.setDescription(normalizeDescription(cardDto.description()));
        card.setDeadline(cardDto.deadline());
        card.setPriority(cardDto.priority());
        card.setKanbanColumn(column);
        card.setPosition(cardDto.position());

        return kanbanCardRepository.save(card);
    }

    /**
     * Moves a single card to a new position, in the same column or in another column of the same board.
     * The client calculates the key between the card's new neighbours, here we only check that the key is
     * well-formed and not used by another card of the target column.
     * */
    @Transactional
    public KanbanCard moveKanbanCard(Integer userId, Long cardId, MoveKanbanCardDto moveDto){
        if(moveDto == null || moveDto.kanbanColumnId() == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kanban column must be specified");

        checkPositionIsValid(moveDto.position());

        User user = userUtility.getUserOrThrow(userId);

        //The same 404 for a missing card and someone else's card, so nobody can probe ids of other users
        KanbanCard card = kanbanCardRepository.findByIdAndKanbanColumnKanbanUser(cardId, user).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Kanban card not found or you don't have access to it"));

        if(card.isArchived())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Archived cards cannot be moved");

        KanbanColumn targetColumn = kanbanColumnRepository.findByIdAndKanbanUser(moveDto.kanbanColumnId(), user).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Kanban column not found or you don't have access to it"));

        //The user may own both boards, but a card can only travel between columns of its own board
        if(card.getKanbanColumn().getKanban().getId() != targetColumn.getKanban().getId())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A card can only be moved to a column of the same board");

        if(kanbanCardRepository.existsByKanbanColumnAndPositionAndIdNot(targetColumn, moveDto.position(), cardId))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Another card in this column already has this position");

        card.setKanbanColumn(targetColumn);
        card.setPosition(moveDto.position());
        return kanbanCardRepository.save(card);
    }

    @Transactional
    public KanbanCard updateKanbanCardTitle(Integer userId, Long cardId, UpdateKanbanCardTitleDto titleDto){
        String title = titleDto == null ? null : titleDto.title();
        checkTitleIsValid(title);

        KanbanCard card = getCardOfUserOrThrow(userId, cardId);
        card.setTitle(title.trim());
        return kanbanCardRepository.save(card);
    }

    /**
     * Replaces the description. Sending null or an empty text removes it.
     * */
    @Transactional
    public KanbanCard updateKanbanCardDescription(Integer userId, Long cardId, UpdateKanbanCardDescriptionDto descriptionDto){
        String description = descriptionDto == null ? null : descriptionDto.description();
        checkDescriptionIsValid(description);

        KanbanCard card = getCardOfUserOrThrow(userId, cardId);
        card.setDescription(normalizeDescription(description));
        return kanbanCardRepository.save(card);
    }

    //The same 404 for a missing card and someone else's card, so nobody can probe ids of other users
    private KanbanCard getCardOfUserOrThrow(Integer userId, Long cardId){
        User user = userUtility.getUserOrThrow(userId);
        return kanbanCardRepository.findByIdAndKanbanColumnKanbanUser(cardId, user).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Kanban card not found or you don't have access to it"));
    }

    private void checkPositionIsValid(String position){
        if(position == null || position.length() > MAX_POSITION_LENGTH || !FractionalIndexUtils.isValidFractionalIndex(position)){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid card position");
        }
    }

    private void checkTitleIsValid(String title){
        if(title == null || title.isBlank()){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Card's title cannot be empty");
        }
        if(title.trim().length() > MAX_TITLE_LENGTH){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Card's title cannot be longer than " + MAX_TITLE_LENGTH + " characters");
        }
    }

    //Description is optional, so null is fine, only the length is checked
    private void checkDescriptionIsValid(String description){
        if(description != null && description.length() > MAX_DESCRIPTION_LENGTH){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Description cannot be longer than " + MAX_DESCRIPTION_LENGTH + " characters");
        }
    }

    //An empty description is stored as null, so "no description" has only one meaning in the database
    private String normalizeDescription(String description){
        if(description == null || description.isBlank()){
            return null;
        }
        return description.trim();
    }
}
