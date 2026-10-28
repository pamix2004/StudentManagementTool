package pawel.michon.timeManagement.core_service.mapper;

import org.springframework.stereotype.Component;
import pawel.michon.timeManagement.core_service.dto.NoteDto;
import pawel.michon.timeManagement.core_service.entity.Note;

@Component
public class NoteMapper {
    public NoteDto toDto(Note note){
        return new NoteDto(note.getId(), note.getBody(), note.getPosition(),note.getTitle());
    }
}
