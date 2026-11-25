package pawel.michon.timeManagement.core_service.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import pawel.michon.timeManagement.core_service.dto.CreateNoteDto;
import pawel.michon.timeManagement.core_service.dto.NoteDto;
import pawel.michon.timeManagement.core_service.dto.UpdateNoteBodyDto;
import pawel.michon.timeManagement.core_service.dto.UpdateNotePositionDto;
import pawel.michon.timeManagement.core_service.dto.UpdateNoteTitleDto;
import pawel.michon.timeManagement.core_service.entity.Note;
import pawel.michon.timeManagement.core_service.mapper.NoteMapper;
import pawel.michon.timeManagement.core_service.service.NoteService;

import java.util.List;

@RestController()
@RequestMapping("/core-service/note")
public class NoteController {
    @Autowired
    NoteService noteService;
    @Autowired
    NoteMapper noteMapper;

    @GetMapping(produces = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<List<NoteDto>> getNotes(@RequestHeader("x-user-id") Integer userId){
        List<Note> notes = noteService.getNotes(userId);
        List<NoteDto> noteDtoList = notes.stream().map(note -> noteMapper.toDto(note)).toList();
        return new ResponseEntity<>(noteDtoList, HttpStatus.OK);
    }

    @PostMapping()
    public ResponseEntity<NoteDto> createNote(@RequestHeader("x-user-id") Integer userId ,@RequestBody CreateNoteDto createNoteDto){
        Note note = noteService.createNote(userId,createNoteDto);

        return new ResponseEntity<>(noteMapper.toDto(note), HttpStatus.CREATED);
    }

    @PatchMapping("/{noteId}/position")
    public ResponseEntity<NoteDto> updateNotePosition(@RequestHeader("x-user-id") Integer userId, @PathVariable("noteId") Long noteId, @RequestBody UpdateNotePositionDto positionDto){
        System.out.println("changing position of note was triggered");
        Note note = noteService.updateNotePosition(userId, noteId, positionDto);

        return new ResponseEntity<>(noteMapper.toDto(note), HttpStatus.OK);
    }

    @PatchMapping("/{noteId}/title")
    public ResponseEntity<NoteDto> updateNoteTitle(@RequestHeader("x-user-id") Integer userId, @PathVariable("noteId") Long noteId, @RequestBody UpdateNoteTitleDto titleDto){
        Note note = noteService.updateNoteTitle(userId, noteId, titleDto);

        return new ResponseEntity<>(noteMapper.toDto(note), HttpStatus.OK);
    }

    @PatchMapping("/{noteId}/body")
    public ResponseEntity<NoteDto> updateNoteBody(@RequestHeader("x-user-id") Integer userId, @PathVariable("noteId") Long noteId, @RequestBody UpdateNoteBodyDto bodyDto){
        Note note = noteService.updateNoteBody(userId, noteId, bodyDto);

        return new ResponseEntity<>(noteMapper.toDto(note), HttpStatus.OK);
    }

    //Called when the user picks one of their tags in the note details dialog. Returns the note with its new list of tags
    //PUT because calling it again with the same tag changes nothing
    @PutMapping("/{noteId}/tags/{tagId}")
    public ResponseEntity<NoteDto> addTagToNote(@RequestHeader("x-user-id") Integer userId, @PathVariable("noteId") Long noteId, @PathVariable("tagId") Long tagId){
        Note note = noteService.addTagToNote(userId, noteId, tagId);
        return new ResponseEntity<>(noteMapper.toDto(note), HttpStatus.OK);
    }

    //Called when the user clicks "x" on a tag of the note. Only removes the tag from this note, the tag itself is kept
    @DeleteMapping("/{noteId}/tags/{tagId}")
    public ResponseEntity<NoteDto> removeTagFromNote(@RequestHeader("x-user-id") Integer userId, @PathVariable("noteId") Long noteId, @PathVariable("tagId") Long tagId){
        Note note = noteService.removeTagFromNote(userId, noteId, tagId);
        return new ResponseEntity<>(noteMapper.toDto(note), HttpStatus.OK);
    }

    //Called after the user confirms deleting a note. 204, because there is nothing to send back
    @DeleteMapping("/{noteId}")
    public ResponseEntity<Void> deleteNote(@RequestHeader("x-user-id") Integer userId, @PathVariable("noteId") Long noteId){
        noteService.deleteNote(userId, noteId);
        return ResponseEntity.noContent().build();
    }
}
