package pawel.michon.timeManagement.core_service.dto;

//null removes the WIP limit from the column
public record UpdateKanbanColumnWipLimitDto(Byte wipLimit) {
}
