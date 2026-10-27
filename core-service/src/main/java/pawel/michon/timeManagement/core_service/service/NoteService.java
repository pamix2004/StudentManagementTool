package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.CreateNoteDto;
import pawel.michon.timeManagement.core_service.entity.Note;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.NoteRepository;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.util.List;

@Service
public class NoteService {
    @Autowired
    UserUtility userUtility;
    @Autowired
    NoteRepository noteRepository;

    public List<Note> getNotes(int userId){
        User user =  userUtility.getUserOrThrow(userId);
        return noteRepository.findByUser(user);
    }

    @Transactional
    public Note createNote(int userId, CreateNoteDto noteDto){
        User user =  userUtility.getUserOrThrow(userId);

        if(noteRepository.existsByUserAndPosition(user,noteDto.position())){
            throw new ResponseStatusException(HttpStatus.CONFLICT, "There already is existing (User,position)");
        }

        Note note = new Note();
        note.setBody(noteDto.body());
        note.setPosition(noteDto.position());
        note.setUser(user);
        return noteRepository.save(note);
    }
}
