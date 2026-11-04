package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.AddTagDTO;
import pawel.michon.timeManagement.core_service.dto.UpdateTagNameDto;
import pawel.michon.timeManagement.core_service.entity.Tag;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.TagRepository;
import pawel.michon.timeManagement.core_service.repository.UserRepository;
import java.util.List;
import java.util.Optional;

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
        String name = tagData.name().trim();

        User user = getUserOrThrow(userId);

        // a single user must not have two tags with the same name
        if (tagRepository.findByNameAndUserId(name, user.getId()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tag with this name already exists!");
        }

        return tagRepository.save(new Tag(name, user));
    }

    /**
     * Changes the name of one of the user's tags.
     * A tag of another user is treated as not found, so it is not revealed that the id exists.
     * */
    @Transactional
    public Tag updateTagName(Integer userId, Long tagId, UpdateTagNameDto nameDto) {
        if (nameDto == null || nameDto.name() == null || nameDto.name().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tag name must not be empty");
        }
        String newName = nameDto.name().trim();

        User user = getUserOrThrow(userId);
        Tag tag = tagRepository.findByIdAndUserId(tagId, user.getId()).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Tag not found or you don't have access to it"));

        // a single user must not have two tags with the same name (keeping the current name is fine)
        Optional<Tag> tagWithSameName = tagRepository.findByNameAndUserId(newName, user.getId());
        if (tagWithSameName.isPresent() && !tagWithSameName.get().getId().equals(tag.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Tag with this name already exists!");
        }

        tag.setName(newName);
        return tagRepository.save(tag);
    }

    /**
     * Deletes one of the user's tags.
     * A tag of another user is treated as not found, so it is not revealed that the id exists.
     * */
    @Transactional
    public void deleteTag(Integer userId, Long tagId) {
        User user = getUserOrThrow(userId);
        Tag tag = tagRepository.findByIdAndUserId(tagId, user.getId()).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Tag not found or you don't have access to it"));

        tagRepository.delete(tag);
    }

    private User getUserOrThrow(Integer userId) {
        return userRepository.findById(userId).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "User with given id does not exist"));
    }
}