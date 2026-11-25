package pawel.michon.timeManagement.core_service.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.BoardStatistics;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.CalendarStatistics;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.ColumnStatistics;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.DeckStatistics;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.FlashcardStatistics;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.FlashcardSummary;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.KanbanStatistics;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.NoteStatistics;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.OverdueCard;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.PriorityCounts;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.TagStatistics;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.TagUsage;
import pawel.michon.timeManagement.core_service.dto.StatisticsDto.WeekdayAverages;
import pawel.michon.timeManagement.core_service.entity.CalendarEvent;
import pawel.michon.timeManagement.core_service.entity.Deck;
import pawel.michon.timeManagement.core_service.entity.Flashcard;
import pawel.michon.timeManagement.core_service.entity.Kanban;
import pawel.michon.timeManagement.core_service.entity.KanbanCard;
import pawel.michon.timeManagement.core_service.entity.KanbanCardPriority;
import pawel.michon.timeManagement.core_service.entity.KanbanColumn;
import pawel.michon.timeManagement.core_service.entity.Note;
import pawel.michon.timeManagement.core_service.entity.Tag;
import pawel.michon.timeManagement.core_service.entity.User;
import pawel.michon.timeManagement.core_service.repository.CalendarEventRepository;
import pawel.michon.timeManagement.core_service.repository.CalendarEventTagRepository;
import pawel.michon.timeManagement.core_service.repository.DeckRepository;
import pawel.michon.timeManagement.core_service.repository.FlashcardRepository;
import pawel.michon.timeManagement.core_service.repository.KanbanCardRepository;
import pawel.michon.timeManagement.core_service.repository.KanbanCardTagRepository;
import pawel.michon.timeManagement.core_service.repository.KanbanColumnRepository;
import pawel.michon.timeManagement.core_service.repository.KanbanRepository;
import pawel.michon.timeManagement.core_service.repository.NoteRepository;
import pawel.michon.timeManagement.core_service.repository.NoteTagRepository;
import pawel.michon.timeManagement.core_service.repository.TagRepository;
import pawel.michon.timeManagement.core_service.repository.TagUsageCount;
import pawel.michon.timeManagement.core_service.util.UserUtility;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Counts the statistics of one user. Nothing is stored, everything is calculated from the current data
 * every time the endpoint is called.
 * */
@Service
public class StatisticsService {

    private static final int CALENDAR_MONTHS_AHEAD = 6;
    private static final int TOP_TAGS_COUNT = 3;

    private final UserUtility userUtility;
    private final DeckRepository deckRepository;
    private final FlashcardRepository flashcardRepository;
    private final KanbanRepository kanbanRepository;
    private final KanbanColumnRepository kanbanColumnRepository;
    private final KanbanCardRepository kanbanCardRepository;
    private final CalendarEventRepository calendarEventRepository;
    private final NoteRepository noteRepository;
    private final TagRepository tagRepository;
    private final NoteTagRepository noteTagRepository;
    private final KanbanCardTagRepository kanbanCardTagRepository;
    private final CalendarEventTagRepository calendarEventTagRepository;

    public StatisticsService(UserUtility userUtility,
                             DeckRepository deckRepository,
                             FlashcardRepository flashcardRepository,
                             KanbanRepository kanbanRepository,
                             KanbanColumnRepository kanbanColumnRepository,
                             KanbanCardRepository kanbanCardRepository,
                             CalendarEventRepository calendarEventRepository,
                             NoteRepository noteRepository,
                             TagRepository tagRepository,
                             NoteTagRepository noteTagRepository,
                             KanbanCardTagRepository kanbanCardTagRepository,
                             CalendarEventTagRepository calendarEventTagRepository) {
        this.userUtility = userUtility;
        this.deckRepository = deckRepository;
        this.flashcardRepository = flashcardRepository;
        this.kanbanRepository = kanbanRepository;
        this.kanbanColumnRepository = kanbanColumnRepository;
        this.kanbanCardRepository = kanbanCardRepository;
        this.calendarEventRepository = calendarEventRepository;
        this.noteRepository = noteRepository;
        this.tagRepository = tagRepository;
        this.noteTagRepository = noteTagRepository;
        this.kanbanCardTagRepository = kanbanCardTagRepository;
        this.calendarEventTagRepository = calendarEventTagRepository;
    }

    @Transactional(readOnly = true)
    public StatisticsDto getStatistics(int userId) {
        User user = userUtility.getUserOrThrow(userId);
        return new StatisticsDto(
                getFlashcardStatistics(userId),
                getKanbanStatistics(user),
                getCalendarStatistics(user),
                getNoteStatistics(user),
                getTagStatistics(userId)
        );
    }

    // ---------- Flashcards ----------

    private FlashcardStatistics getFlashcardStatistics(int userId) {
        List<Deck> decks = deckRepository.findByUserIdOrderByIdAsc(userId);
        List<Flashcard> flashcards = flashcardRepository.findByDeck_User_IdOrderByIdAsc(userId);

        //deck id -> its flashcards
        Map<Long, List<Flashcard>> flashcardsByDeck = new HashMap<>();
        for (Flashcard flashcard : flashcards) {
            flashcardsByDeck.computeIfAbsent(flashcard.getDeck().getId(), id -> new ArrayList<>()).add(flashcard);
        }

        List<DeckStatistics> deckStatistics = new ArrayList<>();
        for (Deck deck : decks) {
            List<Flashcard> deckFlashcards = flashcardsByDeck.getOrDefault(deck.getId(), List.of());
            long correct = 0;
            long incorrect = 0;
            for (Flashcard flashcard : deckFlashcards) {
                correct += flashcard.getCorrectAnswers();
                incorrect += flashcard.getIncorrectAnswers();
            }
            Double correctPercent = correct + incorrect == 0 ? null : percent(correct, correct + incorrect);
            deckStatistics.add(new DeckStatistics(deck.getId(), deck.getTitle(), deckFlashcards.size(),
                    correct, incorrect, correctPercent));
        }

        List<FlashcardSummary> neverAnswered = flashcards.stream()
                .filter(flashcard -> flashcard.getCorrectAnswers() == 0 && flashcard.getIncorrectAnswers() == 0)
                .map(this::toFlashcardSummary)
                .toList();

        //The one answered wrong most often. When two have the same number, the one with fewer correct answers wins
        FlashcardSummary mostProblematic = flashcards.stream()
                .filter(flashcard -> flashcard.getIncorrectAnswers() > 0)
                .max(Comparator.comparingInt(Flashcard::getIncorrectAnswers)
                        .thenComparing(Flashcard::getCorrectAnswers, Comparator.reverseOrder()))
                .map(this::toFlashcardSummary)
                .orElse(null);

        return new FlashcardStatistics(decks.size(), flashcards.size(), neverAnswered.size(),
                deckStatistics, mostProblematic, neverAnswered);
    }

    private FlashcardSummary toFlashcardSummary(Flashcard flashcard) {
        return new FlashcardSummary(flashcard.getId(), flashcard.getDeck().getId(), flashcard.getDeck().getTitle(),
                flashcard.getFront(), flashcard.getCorrectAnswers(), flashcard.getIncorrectAnswers());
    }

    // ---------- Kanban ----------

    private KanbanStatistics getKanbanStatistics(User user) {
        List<Kanban> boards = kanbanRepository.findByUser(user);
        List<KanbanColumn> columns = kanbanColumnRepository.findByKanbanUser(user);
        List<KanbanCard> cards = kanbanCardRepository.findByKanbanColumnKanbanUserAndArchivedFalse(user);
        LocalDateTime now = LocalDateTime.now();

        //column id -> number of its cards
        Map<Long, Integer> cardCountByColumn = new HashMap<>();
        int high = 0;
        int medium = 0;
        int low = 0;
        int none = 0;
        List<KanbanCard> overdueCards = new ArrayList<>();
        for (KanbanCard card : cards) {
            cardCountByColumn.merge(card.getKanbanColumn().getId(), 1, Integer::sum);

            KanbanCardPriority priority = card.getPriority();
            if (priority == null) {
                none++;
            } else if (priority == KanbanCardPriority.high) {
                high++;
            } else if (priority == KanbanCardPriority.medium) {
                medium++;
            } else {
                low++;
            }

            if (isOverdue(card, now)) {
                overdueCards.add(card);
            }
        }

        //board id -> its columns, in the order they are shown on the board
        Map<Integer, List<ColumnStatistics>> columnsByBoard = new HashMap<>();
        int cardsInLimitedColumns = 0;
        int totalWipLimit = 0;
        List<KanbanColumn> sortedColumns = columns.stream()
                .sorted(Comparator.comparing(KanbanColumn::getPosition))
                .toList();
        for (KanbanColumn column : sortedColumns) {
            int cardCount = cardCountByColumn.getOrDefault(column.getId(), 0);
            Integer wipLimit = column.getWipLimit() == null ? null : column.getWipLimit().intValue();
            if (wipLimit != null) {
                cardsInLimitedColumns += cardCount;
                totalWipLimit += wipLimit;
            }
            boolean overWipLimit = wipLimit != null && cardCount > wipLimit;
            columnsByBoard.computeIfAbsent(column.getKanban().getId(), id -> new ArrayList<>())
                    .add(new ColumnStatistics(column.getId(), column.getTitle(), cardCount, wipLimit, overWipLimit));
        }

        List<BoardStatistics> boardStatistics = new ArrayList<>();
        for (Kanban board : boards.stream().sorted(Comparator.comparingInt(Kanban::getId)).toList()) {
            List<ColumnStatistics> boardColumns = columnsByBoard.getOrDefault(board.getId(), List.of());
            int boardCardCount = boardColumns.stream().mapToInt(ColumnStatistics::cardCount).sum();
            int boardOverdueCount = (int) overdueCards.stream()
                    .filter(card -> card.getKanbanColumn().getKanban().getId() == board.getId())
                    .count();
            boardStatistics.add(new BoardStatistics(board.getId(), board.getTitle(), boardCardCount,
                    boardOverdueCount, boardColumns));
        }

        //Most overdue first
        List<OverdueCard> overdueCardList = overdueCards.stream()
                .sorted(Comparator.comparing(KanbanCard::getDeadline))
                .map(card -> new OverdueCard(card.getId(), card.getTitle(), card.getDeadline(),
                        card.getKanbanColumn().getKanban().getId(), card.getKanbanColumn().getKanban().getTitle(),
                        card.getKanbanColumn().getTitle()))
                .toList();

        return new KanbanStatistics(boards.size(), cards.size(), overdueCards.size(),
                new PriorityCounts(high, medium, low, none), cardsInLimitedColumns, totalWipLimit,
                boardStatistics, overdueCardList);
    }

    private boolean isOverdue(KanbanCard card, LocalDateTime now) {
        return card.getDeadline() != null && card.getDeadline().isBefore(now);
    }

    // ---------- Calendar ----------

    private CalendarStatistics getCalendarStatistics(User user) {
        LocalDate today = LocalDate.now();
        LocalDate sixMonthsLater = today.plusMonths(CALENDAR_MONTHS_AHEAD);
        LocalDate thisMonday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate nextMonday = thisMonday.plusWeeks(1);
        LocalDate mondayAfterNext = nextMonday.plusWeeks(1);

        //One query for the whole period, this week starts before today and next week may end after 6 months
        LocalDate loadFrom = thisMonday;
        LocalDate loadTo = sixMonthsLater.isAfter(mondayAfterNext) ? sixMonthsLater : mondayAfterNext;
        List<CalendarEvent> events = calendarEventRepository
                .findByUserAndStartTimeLessThanAndEndTimeGreaterThanOrderByStartTimeAsc(
                        user, loadTo.atStartOfDay(), loadFrom.atStartOfDay());

        int eventCountNextSixMonths = (int) events.stream()
                .filter(event -> overlaps(event, today, sixMonthsLater))
                .count();

        return new CalendarStatistics(
                eventCountNextSixMonths,
                getWeekdayAverages(events, today, sixMonthsLater),
                getWeekdayAverages(events, thisMonday, nextMonday),
                getWeekdayAverages(events, nextMonday, mondayAfterNext)
        );
    }

    //For every day of the week: number of events on such days in [from, to) divided by the number of such days
    private WeekdayAverages getWeekdayAverages(List<CalendarEvent> events, LocalDate from, LocalDate to) {
        Map<DayOfWeek, Integer> eventCount = new EnumMap<>(DayOfWeek.class);
        Map<DayOfWeek, Integer> dayCount = new EnumMap<>(DayOfWeek.class);

        for (LocalDate day = from; day.isBefore(to); day = day.plusDays(1)) {
            DayOfWeek dayOfWeek = day.getDayOfWeek();
            dayCount.merge(dayOfWeek, 1, Integer::sum);
            for (CalendarEvent event : events) {
                if (overlaps(event, day, day.plusDays(1))) {
                    eventCount.merge(dayOfWeek, 1, Integer::sum);
                }
            }
        }

        Map<DayOfWeek, Double> averages = new EnumMap<>(DayOfWeek.class);
        for (DayOfWeek dayOfWeek : DayOfWeek.values()) {
            int days = dayCount.getOrDefault(dayOfWeek, 0);
            double average = days == 0 ? 0 : (double) eventCount.getOrDefault(dayOfWeek, 0) / days;
            averages.put(dayOfWeek, round(average));
        }
        return new WeekdayAverages(from, to, averages);
    }

    //Whether the event takes place at some moment of [from, to). An event with no length counts on the day it starts
    private boolean overlaps(CalendarEvent event, LocalDate from, LocalDate to) {
        LocalDateTime rangeStart = from.atStartOfDay();
        LocalDateTime rangeEnd = to.atStartOfDay();
        boolean startsBeforeRangeEnds = event.getStartTime().isBefore(rangeEnd);
        boolean endsAfterRangeStarts = event.getEndTime().isAfter(rangeStart)
                || !event.getStartTime().isBefore(rangeStart);
        return startsBeforeRangeEnds && endsAfterRangeStarts;
    }

    // ---------- Notes ----------

    private NoteStatistics getNoteStatistics(User user) {
        List<Note> notes = noteRepository.findByUser(user);
        double averageBodyLength = notes.stream()
                .mapToInt(note -> note.getBody() == null ? 0 : note.getBody().length())
                .average()
                .orElse(0);
        return new NoteStatistics(notes.size(), round(averageBodyLength));
    }

    // ---------- Tags ----------

    private TagStatistics getTagStatistics(int userId) {
        List<Tag> tags = tagRepository.findByUserId(userId);
        Map<Long, Long> noteCounts = toMap(noteTagRepository.countUsagesPerTag(userId));
        Map<Long, Long> kanbanCardCounts = toMap(kanbanCardTagRepository.countUsagesPerTag(userId));
        Map<Long, Long> calendarEventCounts = toMap(calendarEventTagRepository.countUsagesPerTag(userId));

        long totalUsages = 0;
        for (Tag tag : tags) {
            totalUsages += noteCounts.getOrDefault(tag.getId(), 0L)
                    + kanbanCardCounts.getOrDefault(tag.getId(), 0L)
                    + calendarEventCounts.getOrDefault(tag.getId(), 0L);
        }

        List<TagUsage> tagUsages = new ArrayList<>();
        for (Tag tag : tags) {
            long noteCount = noteCounts.getOrDefault(tag.getId(), 0L);
            long kanbanCardCount = kanbanCardCounts.getOrDefault(tag.getId(), 0L);
            long calendarEventCount = calendarEventCounts.getOrDefault(tag.getId(), 0L);
            long totalCount = noteCount + kanbanCardCount + calendarEventCount;
            double percentOfAll = totalUsages == 0 ? 0 : percent(totalCount, totalUsages);
            tagUsages.add(new TagUsage(tag.getId(), tag.getName(), noteCount, kanbanCardCount,
                    calendarEventCount, totalCount, percentOfAll));
        }
        //Most used first, tags used the same number of times in alphabetical order
        tagUsages.sort(Comparator.comparingLong(TagUsage::totalCount).reversed()
                .thenComparing(TagUsage::name, String.CASE_INSENSITIVE_ORDER));

        List<TagUsage> topTags = tagUsages.stream()
                .filter(tagUsage -> tagUsage.totalCount() > 0)
                .limit(TOP_TAGS_COUNT)
                .toList();

        return new TagStatistics(totalUsages, tagUsages, topTags);
    }

    private Map<Long, Long> toMap(List<TagUsageCount> usageCounts) {
        Map<Long, Long> map = new HashMap<>();
        for (TagUsageCount usageCount : usageCounts) {
            map.put(usageCount.getTagId(), usageCount.getUsageCount());
        }
        return map;
    }

    // ---------- Helpers ----------

    private double percent(long part, long whole) {
        return round(100.0 * part / whole);
    }

    //Rounds to one decimal place, e.g. 33.3333 -> 33.3
    private double round(double value) {
        return Math.round(value * 10) / 10.0;
    }
}
