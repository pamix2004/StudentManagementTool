package pawel.michon.timeManagement.core_service.dto;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

//Everything returned by GET /core-service/statistics. Percentages are 0-100 rounded to one decimal place
public record StatisticsDto(
        FlashcardStatistics flashcards,
        KanbanStatistics kanban,
        CalendarStatistics calendar,
        NoteStatistics notes,
        TagStatistics tags
) {

    public record FlashcardStatistics(
            int deckCount,
            int flashcardCount,
            int neverAnsweredCount,
            List<DeckStatistics> decks,
            //null when no flashcard has a wrong answer yet
            FlashcardSummary mostProblematicFlashcard,
            List<FlashcardSummary> neverAnsweredFlashcards
    ) {
    }

    public record DeckStatistics(
            long deckId,
            String title,
            int flashcardCount,
            long correctAnswers,
            long incorrectAnswers,
            //null when nobody answered any flashcard of the deck yet
            Double correctPercent
    ) {
    }

    public record FlashcardSummary(
            long flashcardId,
            long deckId,
            String deckTitle,
            String front,
            int correctAnswers,
            int incorrectAnswers
    ) {
    }

    //Only cards that are not archived are counted
    public record KanbanStatistics(
            int boardCount,
            int cardCount,
            int overdueCardCount,
            PriorityCounts cardsByPriority,
            //Sum over the columns that have a WIP limit, e.g. 5 cards / limit 3
            int cardsInLimitedColumns,
            int totalWipLimit,
            List<BoardStatistics> boards,
            List<OverdueCard> overdueCards
    ) {
    }

    public record PriorityCounts(int high, int medium, int low, int none) {
    }

    public record BoardStatistics(
            int boardId,
            String title,
            int cardCount,
            int overdueCardCount,
            List<ColumnStatistics> columns
    ) {
    }

    public record ColumnStatistics(
            long columnId,
            String title,
            int cardCount,
            //null when the column has no WIP limit
            Integer wipLimit,
            boolean overWipLimit
    ) {
    }

    public record OverdueCard(
            long cardId,
            String title,
            LocalDateTime deadline,
            int boardId,
            String boardTitle,
            String columnTitle
    ) {
    }

    public record CalendarStatistics(
            //Events that take place between today and the same day 6 months from now
            int eventCountNextSixMonths,
            WeekdayAverages nextSixMonths,
            WeekdayAverages thisWeek,
            WeekdayAverages nextWeek
    ) {
    }

    //Average number of events on each day of the week in [from, to). An event lasting several days counts on each of them
    public record WeekdayAverages(
            LocalDate from,
            LocalDate to,
            Map<DayOfWeek, Double> averageEventsPerDay
    ) {
    }

    public record NoteStatistics(
            int noteCount,
            //Average number of characters in the body of a note, 0 when there are no notes
            double averageBodyLength
    ) {
    }

    public record TagStatistics(
            //How many times tags were attached in total (notes + kanban cards + calendar events)
            long totalUsages,
            //All tags of the user, most used first
            List<TagUsage> tags,
            //The first 3 tags of the list above that are used at least once
            List<TagUsage> topTags
    ) {
    }

    public record TagUsage(
            long tagId,
            String name,
            long noteCount,
            long kanbanCardCount,
            long calendarEventCount,
            long totalCount,
            double percentOfAllUsages
    ) {
    }
}
