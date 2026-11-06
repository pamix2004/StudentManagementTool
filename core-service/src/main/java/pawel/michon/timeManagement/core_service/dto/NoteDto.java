package pawel.michon.timeManagement.core_service.dto;

import java.util.List;

public record NoteDto(long id, String body, String position, String title, List<TagDto> tags) {
}
