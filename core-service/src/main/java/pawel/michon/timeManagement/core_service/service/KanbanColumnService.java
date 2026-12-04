package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.AddKanbanColumnDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanColumnPositionDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanColumnTitleDto;
import pawel.michon.timeManagement.core_service.dto.UpdateKanbanColumnWipLimitDto;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.KanbanCard;
import pawel.michon.timeManagement.core_service.entity.KanbanColumn;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.KanbanCardRepository;
import pawel.michon.timeManagement.core_service.repository.KanbanColumnRepository;
import pawel.michon.timeManagement.core_service.repository.KanbanRepository;
import pawel.michon.timeManagement.core_service.util.FractionalIndexUtils;
import pawel.michon.timeManagement.core_service.util.KanbanUtility;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.util.List;

@Service
public class KanbanColumnService {

    @Autowired
    KanbanColumnRepository kanbanColumnRepository;

    @Autowired
    KanbanRepository kanbanRepository;

    @Autowired
    KanbanCardRepository kanbanCardRepository;

    @Autowired
    UserUtility userUtility;

    @Autowired
    KanbanUtility kanbanUtility;

    @Transactional(readOnly = true)
    public List<KanbanColumn> getKanbanColumnData(Integer userId,int kanbanBoardId){
        //Let's even check if given user exists
        User user = userUtility.getUserOrThrow(userId);

        //We need to check if given kanban_board id is user's property, if user is not the owner of the kanban_board we should throw an error
        Kanban kanban = kanbanUtility.getOwnedKanbanOrThrow(kanbanBoardId,user);

        return kanbanColumnRepository.findByKanban(kanban);

    }

    @Transactional
    /**
     * It adds
     * */
    public KanbanColumn addKanbanColumn(Integer userId, AddKanbanColumnDto columnDto){

        if(columnDto.kanbanBoardId()==null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kanban board must be specified");

        //Let's even check if given user exists
        User user = userUtility.getUserOrThrow(userId);


        //we need to parse 255 characters limit, columns can have same names, I don't care
        if (!isTitleValid(columnDto.title())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kanban board's title cannot be empty and has to be below 255 characters");
        }



        checkWipLimitIsValid(columnDto.wipLimit());

        checkPositionIsValid(columnDto.position());

        //We need to check if given kanban_board id is user's property, if user is not the owner of the kanban_board we should throw an error
        Kanban kanban = kanbanUtility.getOwnedKanbanOrThrow(columnDto.kanbanBoardId(),user);

        if(kanbanColumnRepository.countByKanban(kanban) >= MAX_COLUMNS)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot have more than " + MAX_COLUMNS + " columns");

        if(kanbanColumnRepository.existsByKanbanAndPosition(kanban, columnDto.position()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Another column on this board already has this position");

        String newTitle = columnDto.title().trim();

        KanbanColumn kanbanColumn = new KanbanColumn();
        kanbanColumn.setTitle(newTitle);
        kanbanColumn.setKanban(kanban);
        kanbanColumn.setPosition(columnDto.position());
        kanbanColumn.setWipLimit(columnDto.wipLimit());

        return kanbanColumnRepository.save(kanbanColumn);


    }

    /**
     * Moves a single column to a new position. The client calculates the key between its new neighbours,
     * here we only check that the key is well-formed and not used by another column of the same board.
     * */
    @Transactional
    public KanbanColumn updateKanbanColumnPosition(Integer userId, Long columnId, UpdateKanbanColumnPositionDto positionDto){
        User user = userUtility.getUserOrThrow(userId);

        //The same 404 for a missing column and someone else's column, so nobody can probe ids of other users
        KanbanColumn column = kanbanColumnRepository.findByIdAndKanbanUser(columnId, user).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Kanban column not found or you don't have access to it"));

        checkPositionIsValid(positionDto.position());

        if(kanbanColumnRepository.existsByKanbanAndPositionAndIdNot(column.getKanban(), positionDto.position(), columnId))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Another column on this board already has this position");

        column.setPosition(positionDto.position());
        return kanbanColumnRepository.save(column);
    }

    /**
     * Renames a single column. Titles don't have to be unique, so only the owner and the length are checked.
     * */
    @Transactional
    public KanbanColumn updateKanbanColumnTitle(Integer userId, Long columnId, UpdateKanbanColumnTitleDto titleDto){
        if (titleDto == null || !isTitleValid(titleDto.title())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Column's title cannot be empty and has to be below 255 characters");
        }

        User user = userUtility.getUserOrThrow(userId);

        //The same 404 for a missing column and someone else's column, so nobody can probe ids of other users
        KanbanColumn column = kanbanColumnRepository.findByIdAndKanbanUser(columnId, user).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Kanban column not found or you don't have access to it"));

        column.setTitle(titleDto.title().trim());
        return kanbanColumnRepository.save(column);
    }

    /**
     * Changes the WIP limit of a column, sending null removes it. The limit can be set below the number of cards
     * the column already has: it is not enforced, the board only highlights a column that is over its limit.
     * */
    @Transactional
    public KanbanColumn updateKanbanColumnWipLimit(Integer userId, Long columnId, UpdateKanbanColumnWipLimitDto wipLimitDto){
        if(wipLimitDto == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "WIP limit must be specified");

        checkWipLimitIsValid(wipLimitDto.wipLimit());

        User user = userUtility.getUserOrThrow(userId);

        //The same 404 for a missing column and someone else's column, so nobody can probe ids of other users
        KanbanColumn column = kanbanColumnRepository.findByIdAndKanbanUser(columnId, user).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Kanban column not found or you don't have access to it"));

        column.setWipLimit(wipLimitDto.wipLimit());
        return kanbanColumnRepository.save(column);
    }

    /**
     * Deletes a column together with all of its cards. Archived cards are not linked to any column, so they are kept
     * in the archive of the board and can be restored to another column later. The tags themselves are kept.
     * */
    @Transactional
    public void deleteKanbanColumn(Integer userId, Long columnId){
        User user = userUtility.getUserOrThrow(userId);

        //The same 404 for a missing column and someone else's column, so nobody can probe ids of other users
        KanbanColumn column = kanbanColumnRepository.findByIdAndKanbanUser(columnId, user).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Kanban column not found or you don't have access to it"));

        //The cards are deleted through JPA first, so CascadeType.REMOVE on cardTags also deletes their rows in
        //kanban_cards_tags. This way it does not depend on the foreign keys in the database having ON DELETE CASCADE
        List<KanbanCard> cards = kanbanCardRepository.findByKanbanColumn(column);
        kanbanCardRepository.deleteAll(cards);
        kanbanColumnRepository.delete(column);
    }


    private static final int MAX_COLUMNS = 5;

    //Same as the varchar(255) size of the position column
    private static final int MAX_POSITION_LENGTH = 255;

    private static final int MAX_TITLE_LENGTH = 255;

    private static final int MIN_WIP_LIMIT = 1;
    private static final int MAX_WIP_LIMIT = 25;

    //null means "no limit" and is always valid
    private void checkWipLimitIsValid(Byte wipLimit){
        if(wipLimit != null && (wipLimit < MIN_WIP_LIMIT || wipLimit > MAX_WIP_LIMIT)){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "WIP limit can only be between " + MIN_WIP_LIMIT + " and " + MAX_WIP_LIMIT);
        }
    }

    private void checkPositionIsValid(String position){
        if(position == null || position.length() > MAX_POSITION_LENGTH || !FractionalIndexUtils.isValidFractionalIndex(position)){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid column position");
        }
    }


    // A title is valid if it is not null, not blank, and at most 255 characters after trimming
    private boolean isTitleValid(String title) {
        if (title == null) {
            return false;
        }
        String trimmed = title.trim();
        return !trimmed.isEmpty() && trimmed.length() <= MAX_TITLE_LENGTH;
    }

}
