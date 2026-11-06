package pawel.michon.timeManagement.core_service.mapper;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.NoteDto;
import pawel.michon.timeManagement.core_service.dto.TagDto;
import pawel.michon.timeManagement.core_service.entity.Note;
import pawel.michon.timeManagement.core_service.entity.NoteTag;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Component
public class NoteMapper {
    private final TagMapper tagMapper;

    public NoteMapper(TagMapper tagMapper) {
        this.tagMapper = tagMapper;
    }

    //note.getNoteTags() should already be loaded - the repository methods do that with @EntityGraph
    public NoteDto toDto(Note note){
        List<TagDto> tags = new ArrayList<>();
        for (NoteTag noteTag : note.getNoteTags()) {
            tags.add(tagMapper.toDto(noteTag.getTag()));
        }
        //The database returns the rows in no particular order, sorting keeps the tags in the same place every time
        tags.sort(Comparator.comparing(TagDto::name));

        return new NoteDto(note.getId(), note.getBody(), note.getPosition(), note.getTitle(), tags);
    }
}
