package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.AddKanbanColumnDto;
import pawel.michon.timeManagement.core_service.dto.AddKanbanDto;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.KanbanColumn;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.KanbanColumnRepository;
import pawel.michon.timeManagement.core_service.repository.KanbanRepository;
import pawel.michon.timeManagement.core_service.util.KanbanUtility;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.util.List;
import java.util.Optional;

@Service
public class KanbanColumnService {

    @Autowired
    KanbanColumnRepository kanbanColumnRepository;

    @Autowired
    KanbanRepository kanbanRepository;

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



        //If WIP is below 0 or higher than 100 we can throw an error
        if((columnDto.wipLimit() !=null) && (columnDto.wipLimit()<1 || columnDto.wipLimit()>25))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "WIP can only be between 1 and 25 ");

        //We need to check if given kanban_board id is user's property, if user is not the owner of the kanban_board we should throw an error
        Kanban kanban = kanbanUtility.getOwnedKanbanOrThrow(columnDto.kanbanBoardId(),user);

        Optional<KanbanColumn> lastKanbanColumn = kanbanColumnRepository.findFirstByKanbanIdOrderByPositionDesc(kanban.getId());

        //If the board has no columns yet, we treat the last position as 0, so the new column gets position 1
        int lastColumn = 0;
        if(lastKanbanColumn.isPresent()){
            lastColumn = lastKanbanColumn.get().getPosition();
        }

        if(lastColumn>=10)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "You cannot have more than 10 columns");









        String newTitle = columnDto.title().trim();

        KanbanColumn kanbanColumn = new KanbanColumn();
        kanbanColumn.setTitle(newTitle);
        kanbanColumn.setKanban(kanban);
        kanbanColumn.setPosition((byte) (lastColumn+1));
        kanbanColumn.setWipLimit(columnDto.wipLimit());

        return kanbanColumnRepository.save(kanbanColumn);


    }




    private static final int MAX_TITLE_LENGTH = 255;


    // A title is valid if it is not null, not blank, and at most 255 characters after trimming
    private boolean isTitleValid(String title) {
        if (title == null) {
            return false;
        }
        String trimmed = title.trim();
        return !trimmed.isEmpty() && trimmed.length() <= MAX_TITLE_LENGTH;
    }

}
