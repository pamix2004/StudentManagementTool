package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.AddTagDTO;
import pawel.michon.timeManagement.core_service.entity.Tag;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.TagRepository;
import pawel.michon.timeManagement.core_service.repository.UserRepository;
import java.util.List;

@Service
public class TagService {

    @Autowired
    TagRepository tagRepository;

    @Autowired
    UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<Tag> getTagsForUser(Integer userId) {
        User user = getUserOrThrow(userId);
        return tagRepository.findByUserId(user.getId());
    }

    @Transactional
    public Tag addTag(Integer userId, AddTagDTO tagData) {
        if (tagData == null || tagData.name() == null || tagData.name().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tag name must not be empty");
        }

        User user = getUserOrThrow(userId);

        // a single user must not have two tags with the same name
        if (tagRepository.findByNameAndUserId(tagData.name(), user.getId()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tag with this name already exists!");
        }

        return tagRepository.save(new Tag(tagData.name(), user));
    }

    private User getUserOrThrow(Integer userId) {
        return userRepository.findById(userId).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "User with given id does not exist"));
    }
}