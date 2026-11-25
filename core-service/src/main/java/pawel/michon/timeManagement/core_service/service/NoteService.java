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
import pawel.michon.timeManagement.core_service.entity.NoteTag;
import pawel.michon.timeManagement.core_service.entity.Tag;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.NoteRepository;
import pawel.michon.timeManagement.core_service.repository.NoteTagRepository;
import pawel.michon.timeManagement.core_service.repository.TagRepository;
import pawel.michon.timeManagement.core_service.util.FractionalIndexUtils;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.util.List;

@Service
public class NoteService {
    @Autowired
    UserUtility userUtility;
    @Autowired
    NoteRepository noteRepository;
    @Autowired
    NoteTagRepository noteTagRepository;
    @Autowired
    TagRepository tagRepository;

    //Same as the varchar(255) size of the position column
    private static final int MAX_POSITION_LENGTH = 255;
    //Same as the varchar(255) size of the title column
    private static final int MAX_TITLE_LENGTH = 255;
    //Same as the size of the TEXT body column
    private static final int MAX_BODY_LENGTH = 65535;

    @Transactional(readOnly = true)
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

    /**
     * Deletes a note for good. Its rows in notes_tags are deleted with it (CascadeType.REMOVE on noteTags),
     * the tags themselves are kept.
     * */
    @Transactional
    public void deleteNote(int userId, long noteId){
        User user =  userUtility.getUserOrThrow(userId);
        //Throws the same 404 for a missing note and someone else's note
        Note note = getNoteOfUserOrThrow(noteId, user);
        noteRepository.delete(note);
    }

    /**
     * Attaches one of the user's tags to a note (adds a row to notes_tags).
     * Both the note and the tag must belong to the user.
     * If the tag is already attached nothing changes, so sending the same request twice is not an error.
     * */
    @Transactional
    public Note addTagToNote(int userId, long noteId, Long tagId){
        //Also checks that the user exists
        User user = userUtility.getUserOrThrow(userId);
        Note note = getNoteOfUserOrThrow(noteId, user);

        //The same 404 for a missing tag and someone else's tag, so nobody can attach tags of other users
        Tag tag = tagRepository.findByIdAndUserId(tagId, userId).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Tag not found or you don't have access to it"));

        if(findNoteTag(note, tagId) != null){
            return note;
        }

        NoteTag savedNoteTag = noteTagRepository.save(new NoteTag(note, tag));
        //Also added to the note itself, so the returned note already contains the new tag
        note.getNoteTags().add(savedNoteTag);
        return note;
    }

    /**
     * Detaches a tag from a note (deletes its row from notes_tags). The tag itself and the note stay.
     * If the tag is not attached nothing changes, so sending the same request twice is not an error.
     * */
    @Transactional
    public Note removeTagFromNote(int userId, long noteId, Long tagId){
        User user = userUtility.getUserOrThrow(userId);
        Note note = getNoteOfUserOrThrow(noteId, user);

        NoteTag noteTag = findNoteTag(note, tagId);
        if(noteTag == null){
            return note;
        }

        noteTagRepository.delete(noteTag);
        //Also removed from the note itself, so the returned note no longer contains the tag
        note.getNoteTags().remove(noteTag);
        return note;
    }

    //Returns the row of notes_tags that connects the note with the tag, or null when the tag is not attached
    private NoteTag findNoteTag(Note note, Long tagId){
        for (NoteTag noteTag : note.getNoteTags()) {
            if(noteTag.getTag().getId().equals(tagId)){
                return noteTag;
            }
        }
        return null;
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
