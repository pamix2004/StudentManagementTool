package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.AddKanbanCardDto;
import pawel.michon.timeManagement.core_service.dto.MoveKanbanCardDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanCardDeadlineDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanCardDescriptionDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanCardPriorityDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanCardTitleDto;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.KanbanCard;
import pawel.michon.timeManagement.core_service.entity.KanbanCardTag;
import pawel.michon.timeManagement.core_service.entity.KanbanColumn;
import pawel.michon.timeManagement.core_service.entity.Tag;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.KanbanCardRepository;
import pawel.michon.timeManagement.core_service.repository.KanbanCardTagRepository;
import pawel.michon.timeManagement.core_service.repository.KanbanColumnRepository;
import pawel.michon.timeManagement.core_service.repository.TagRepository;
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
    KanbanCardTagRepository kanbanCardTagRepository;

    @Autowired
    TagRepository tagRepository;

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

    /**
     * Replaces the priority. Sending null removes it, the same as creating a card without a priority.
     * */
    @Transactional
    public KanbanCard updateKanbanCardPriority(Integer userId, Long cardId, UpdateKanbanCardPriorityDto priorityDto){
        if(priorityDto == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Priority must be specified");

        KanbanCard card = getCardOfUserOrThrow(userId, cardId);
        card.setPriority(priorityDto.priority());
        return kanbanCardRepository.save(card);
    }

    /**
     * Replaces the deadline. Sending null removes it, the same as creating a card without a deadline.
     * A deadline in the past is allowed, like when creating a card, the clients show such a card as overdue.
     * */
    @Transactional
    public KanbanCard updateKanbanCardDeadline(Integer userId, Long cardId, UpdateKanbanCardDeadlineDto deadlineDto){
        if(deadlineDto == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Deadline must be specified");

        KanbanCard card = getCardOfUserOrThrow(userId, cardId);
        card.setDeadline(deadlineDto.deadline());
        return kanbanCardRepository.save(card);
    }

    /**
     * Deletes a card for good. Its rows in kanban_cards_tags are deleted with it (CascadeType.REMOVE on cardTags),
     * the tags themselves are kept, so they stay on the user's other cards and notes.
     * */
    @Transactional
    public void deleteKanbanCard(Integer userId, Long cardId){
        //Also checks that the user exists and owns the card
        KanbanCard card = getCardOfUserOrThrow(userId, cardId);
        kanbanCardRepository.delete(card);
    }

    /**
     * Attaches one of the user's tags to a card (adds a row to kanban_cards_tags).
     * Both the card and the tag must belong to the user.
     * If the tag is already attached nothing changes, so sending the same request twice is not an error.
     * */
    @Transactional
    public KanbanCard addTagToCard(Integer userId, Long cardId, Long tagId){
        //Also checks that the user exists
        KanbanCard card = getCardOfUserOrThrow(userId, cardId);

        //The same 404 for a missing tag and someone else's tag, so nobody can attach tags of other users
        Tag tag = tagRepository.findByIdAndUserId(tagId, userId).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Tag not found or you don't have access to it"));

        if(findCardTag(card, tagId) != null){
            return card;
        }

        KanbanCardTag savedCardTag = kanbanCardTagRepository.save(new KanbanCardTag(card, tag));
        //Also added to the card itself, so the returned card already contains the new tag
        card.getCardTags().add(savedCardTag);
        return card;
    }

    /**
     * Detaches a tag from a card (deletes its row from kanban_cards_tags). The tag itself and the card stay.
     * If the tag is not attached nothing changes, so sending the same request twice is not an error.
     * */
    @Transactional
    public KanbanCard removeTagFromCard(Integer userId, Long cardId, Long tagId){
        KanbanCard card = getCardOfUserOrThrow(userId, cardId);

        KanbanCardTag cardTag = findCardTag(card, tagId);
        if(cardTag == null){
            return card;
        }

        kanbanCardTagRepository.delete(cardTag);
        //Also removed from the card itself, so the returned card no longer contains the tag
        card.getCardTags().remove(cardTag);
        return card;
    }

    //Returns the row of kanban_cards_tags that connects the card with the tag, or null when the tag is not attached
    private KanbanCardTag findCardTag(KanbanCard card, Long tagId){
        for (KanbanCardTag cardTag : card.getCardTags()) {
            if(cardTag.getTag().getId().equals(tagId)){
                return cardTag;
            }
        }
        return null;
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
