package pawel.michon.timeManagement.core_service.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pawel.michon.timeManagement.core_service.dto.CreateNoteDto;
import pawel.michon.timeManagement.core_service.dto.UpdateNoteBodyDto;
import pawel.michon.timeManagement.core_service.dto.UpdateNotePositionDto;
import pawel.michon.timeManagement.core_service.dto.UpdateNoteTitleDto;
import pawel.michon.timeManagement.core_service.entity.Note;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.NoteRepository;
import pawel.michon.timeManagement.core_service.util.FractionalIndexUtils;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.util.List;

@Service
public class NoteService {
    @Autowired
    UserUtility userUtility;
    @Autowired
    NoteRepository noteRepository;

    //Same as the varchar(255) size of the position column
    private static final int MAX_POSITION_LENGTH = 255;
    //Same as the varchar(255) size of the title column
    private static final int MAX_TITLE_LENGTH = 255;
    //Same as the size of the TEXT body column
    private static final int MAX_BODY_LENGTH = 65535;

    public List<Note> getNotes(int userId){
        User user =  userUtility.getUserOrThrow(userId);
        return noteRepository.findByUser(user);
    }

    @Transactional
    public Note createNote(int userId, CreateNoteDto noteDto){
        User user =  userUtility.getUserOrThrow(userId);

        checkPositionIsValid(noteDto.position());
        checkTitleIsValid(noteDto.title());
        checkBodyIsValid(noteDto.body());

        if(noteRepository.existsByUserAndPosition(user,noteDto.position())){
            throw new ResponseStatusException(HttpStatus.CONFLICT, "There already is existing (User,position)");
        }

        Note note = new Note();
        note.setBody(noteDto.body());
        note.setPosition(noteDto.position());
        note.setUser(user);
        note.setTitle(noteDto.title());
        return noteRepository.save(note);
    }

    /**
     * Moves a single note to a new position. The client calculates the key between its new neighbours,
     * here we only check that the key is well-formed and not used by another note of the same user.
     * */
    @Transactional
    public Note updateNotePosition(int userId, long noteId, UpdateNotePositionDto positionDto){
        User user =  userUtility.getUserOrThrow(userId);
        Note note = getNoteOfUserOrThrow(noteId, user);

        checkPositionIsValid(positionDto.position());

        if(noteRepository.existsByUserAndPositionAndIdNot(user, positionDto.position(), noteId)){
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Another note already has this position");
        }

        note.setPosition(positionDto.position());
        return noteRepository.save(note);
    }

    @Transactional
    public Note updateNoteTitle(int userId, long noteId, UpdateNoteTitleDto titleDto){
        User user =  userUtility.getUserOrThrow(userId);
        Note note = getNoteOfUserOrThrow(noteId, user);

        checkTitleIsValid(titleDto.title());

        note.setTitle(titleDto.title());
        return noteRepository.save(note);
    }

    @Transactional
    public Note updateNoteBody(int userId, long noteId, UpdateNoteBodyDto bodyDto){
        User user =  userUtility.getUserOrThrow(userId);
        Note note = getNoteOfUserOrThrow(noteId, user);

        checkBodyIsValid(bodyDto.body());

        note.setBody(bodyDto.body());
        return noteRepository.save(note);
    }

    //The same 404 for a missing note and someone else's note, so nobody can probe ids of other users
    private Note getNoteOfUserOrThrow(long noteId, User user){
        return noteRepository.findByIdAndUser(noteId, user).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Note not found or you don't have access to it"));
    }

    private void checkPositionIsValid(String position){
        if(position == null || position.length() > MAX_POSITION_LENGTH || !FractionalIndexUtils.isValidFractionalIndex(position)){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid note position");
        }
    }

    private void checkTitleIsValid(String title){
        if(title == null || title.isBlank()){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title cannot be empty");
        }
        if(title.length() > MAX_TITLE_LENGTH){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Title cannot be longer than " + MAX_TITLE_LENGTH + " characters");
        }
    }

    private void checkBodyIsValid(String body){
        if(body == null){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Body is missing");
        }
        if(body.length() > MAX_BODY_LENGTH){
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Body cannot be longer than " + MAX_BODY_LENGTH + " characters");
        }
    }
}
