package pawel.michon.timeManagement.core_service.dto;

//Sent after every answer while learning. Boolean instead of boolean, so a missing field gives 400 instead of false
public record AnswerFlashcardDto(Boolean correct) {
}
