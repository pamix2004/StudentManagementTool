package pawel.michon.timeManagement.core_service.util;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.UserRepository;

@Component
public class UserUtility {

    @Autowired
    UserRepository userRepository;

    public User getUserOrThrow(Integer userId) throws ResponseStatusException{
        return userRepository.findById(userId).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "User with given id does not exist"));
    }
}
