package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.KanbanRepository;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.util.List;

@Service
public class KanbanService {
    @Autowired
    UserUtility userUtility;
    @Autowired
    KanbanRepository kanbanRepository;

    public List<Kanban> getKanbanBoards(int userId){
        User user =  userUtility.getUserOrThrow(userId);
        return kanbanRepository.findByUser(user);
    }
}
