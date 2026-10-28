package pawel.michon.timeManagement.core_service.dto;


public record AddKanbanColumnDto(String title, Integer kanbanBoardId, Byte wipLimit, String position) {
}
