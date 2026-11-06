package pawel.michon.timeManagement.core_service.dto;

public record FlashcardDto(long id, String front, String back, int correctAnswers, int incorrectAnswers, long deckId) {
}
