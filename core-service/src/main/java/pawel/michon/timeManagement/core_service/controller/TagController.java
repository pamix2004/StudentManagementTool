package pawel.michon.timeManagement.core_service.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.*;
import pawel.michon.timeManagement.core_service.dto.AddTagDTO;
import pawel.michon.timeManagement.core_service.dto.TagDto;
import pawel.michon.timeManagement.core_service.dto.UpdateTagNameDto;
import pawel.michon.timeManagement.core_service.entity.Tag;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.mapper.TagMapper;
import pawel.michon.timeManagement.core_service.repository.TagRepository;
import pawel.michon.timeManagement.core_service.repository.UserRepository;
import pawel.michon.timeManagement.core_service.service.TagService;

import java.util.List;
import java.util.Optional;



import java.util.List;

@RestController
@RequestMapping("/core-service/tag")
public class TagController {

    private final TagService tagService;

    private final TagMapper tagMapper;

    public TagController(TagService tagService, TagMapper tagMapper) {
        this.tagService = tagService;
        this.tagMapper = tagMapper;
    }

    @GetMapping()
    public ResponseEntity<List<TagDto>> getTags(@RequestHeader("x-user-id") Integer userId) {
        List<Tag> tags = tagService.getTagsForUser(userId);
        List<TagDto> listTagDto = tags.stream().map(tag->tagMapper.toDto(tag)).toList();
        return new ResponseEntity<>(listTagDto, HttpStatus.OK);
    }

    //Called when the user adds a tag on the tags page. Returns the created tag, so the client gets its id
    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<TagDto> addTag(@RequestHeader("x-user-id") Integer userId,
                                         @RequestBody AddTagDTO tagData) {
        Tag tag = tagService.addTag(userId, tagData);
        return new ResponseEntity<>(tagMapper.toDto(tag), HttpStatus.CREATED);
    }

    //Called when the user renames a tag on the tags page. Returns the tag with its new name
    @PatchMapping(value = "/{tagId}", consumes = MediaType.APPLICATION_JSON_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<TagDto> updateTagName(@RequestHeader("x-user-id") Integer userId,
                                                @PathVariable("tagId") Long tagId,
                                                @RequestBody UpdateTagNameDto nameDto) {
        Tag tag = tagService.updateTagName(userId, tagId, nameDto);
        return new ResponseEntity<>(tagMapper.toDto(tag), HttpStatus.OK);
    }

    //Called when the user deletes a tag on the tags page
    @DeleteMapping("/{tagId}")
    public ResponseEntity<Void> deleteTag(@RequestHeader("x-user-id") Integer userId,
                                          @PathVariable("tagId") Long tagId) {
        tagService.deleteTag(userId, tagId);
        return ResponseEntity.noContent().build();
    }


}
