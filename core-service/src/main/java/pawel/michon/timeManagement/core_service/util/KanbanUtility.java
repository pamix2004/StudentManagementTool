package pawel.michon.timeManagement.core_service.util;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.KanbanRepository;

@Component
public class KanbanUtility {

    private final KanbanRepository kanbanRepository;

    public KanbanUtility(KanbanRepository kanbanRepository) {
        this.kanbanRepository = kanbanRepository;
    }

    // Returns the board if the user owns it, otherwise throws
    public Kanban getOwnedKanbanOrThrow(int kanbanId, User user) {
        return kanbanRepository.findByIdAndUser(kanbanId, user)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Kanban board not found or you don't have access to it"));
    }

    // Plain yes/no check, if you ever need it without throwing
    public boolean isOwner(int kanbanId, User user) {
        return kanbanRepository.existsByIdAndUser(kanbanId, user);
    }
}