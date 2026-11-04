package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.AddKanbanDto;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.KanbanRepository;
import pawel.michon.timeManagement.core_service.util.KanbanUtility;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.util.List;
import java.util.Optional;

@Service
public class KanbanService {
    @Autowired
    UserUtility userUtility;
    @Autowired
    KanbanRepository kanbanRepository;
    @Autowired
    KanbanUtility kanbanUtility;

    public List<Kanban> getKanbanBoards(int userId){
        User user =  userUtility.getUserOrThrow(userId);
        return kanbanRepository.findByUser(user);
    }

    public Kanban getSingleKanbanBoard(int userId, int kanbanBoard){
        User user =  userUtility.getUserOrThrow(userId);
        //Throws 404 if the board doesn't exist or belongs to someone else
        return kanbanUtility.getOwnedKanbanOrThrow(kanbanBoard, user);
    }

    @Transactional
    public Kanban addKanbanBoard(Integer userId, AddKanbanDto kanbanDto) {
        if (kanbanDto == null ||!isTitleValid(kanbanDto.title())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kanban board's title must not be empty");
        }
        String title = kanbanDto.title().trim();

        User user = userUtility.getUserOrThrow(userId);

        // a single user must not have two kanban boards with the same name
        if (kanbanRepository.existsByUserAndTitle(user,title)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Kanban board with this name already exists!");
        }

        Kanban newKanban= new Kanban();
        newKanban.setTitle(title);
        newKanban.setUser(user);

        return kanbanRepository.save(newKanban);
    }

    @Transactional
    public void deleteKanbanBoard(Integer userId, int kanbanId) {

        User user = userUtility.getUserOrThrow(userId);

        Optional<Kanban> kanbanBoard =  kanbanRepository.findByIdAndUser(kanbanId,user);
        if(!kanbanBoard.isPresent()){
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "You don't have access to the kanban board that you want to delete");
        }


        kanbanRepository.delete(kanbanBoard.get());
    }

    @Transactional
    public void editKanbanBoard(Integer userId, int kanbanId, String newTitle) {

        if (!isTitleValid(newTitle)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kanban board's title cannot be empty and has to be below 255 characters");
        }
        String title = newTitle.trim();

        User user = userUtility.getUserOrThrow(userId);

        //If user tries to edit kanban they don't possess we should throw an error
        Kanban kanban = kanbanRepository.findByIdAndUser(kanbanId, user)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "You don't have access to the kanban board that you want to edit"));

        //If we try to assign the title that already exists for a given user, we should throw an error
        if (kanbanRepository.existsByUserAndTitleAndIdNot(user, title, kanbanId))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Kanban board with this name already exists!");

        kanban.setTitle(title);
        kanbanRepository.save(kanban);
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
