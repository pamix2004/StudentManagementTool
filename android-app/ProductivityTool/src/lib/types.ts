export type Tag = {
  id: number;
  name: string;
};

export type Note = {
  id: number;
  title: string;
  body: string;
  // Fractional index key, notes are ordered by it.
  position: string;
  // Sorted by name by the backend.
  tags: Tag[];
};

// startTime / endTime are local date-times without a timezone, e.g. "2026-11-02T10:00:00".
export type CalendarEvent = {
  id: number;
  title: string;
  description: string | null;
  startTime: string;
  endTime: string;
  allDay: boolean;
  // Sorted by name by the backend.
  tags: Tag[];
};


export type Deck = {
  id: number;
  title: string;
};

// Mirrors FlashcardDto from the backend. The counters are increased by every answer given while learning.
export type Flashcard = {
  id: number;
  front: string;
  back: string;
  correctAnswers: number;
  incorrectAnswers: number;
  deckId: number;
};

export type KanbanBoard = {
  id: number;
  title: string;
};

export type KanbanColumn = {
  id: number;
  title: string;
  // null means the column has no limit.
  wipLimit: number | null;
  // Fractional index key, columns are ordered by it.
  position: string;
};

// Lowercase on purpose, the backend enum uses the same lowercase names.
export type KanbanCardPriority = "low" | "medium" | "high";

// A card on the board. The board endpoint never returns archived cards, so a card here always has a column and a position.
export type KanbanCard = {
  id: number;
  title: string;
  description: string | null;
  // Local date-time without a timezone, e.g. "2026-11-05T18:00:00".
  deadline: string | null;
  priority: KanbanCardPriority | null;
  archived: boolean;
  // When the card was archived, null for cards on the board.
  archivedAt: string | null;
  // Fractional index key, cards are ordered by it inside their column.
  position: string;
  kanbanColumnId: number;
  // Sorted by name by the backend.
  tags: Tag[];
};

// The same KanbanCardDisplayDto, but for a card in the archive of a board. Archiving unlinks the card
// from its column, so it has no column and no position until it is restored.
export type ArchivedKanbanCard = {
  id: number;
  title: string;
  description: string | null;
  deadline: string | null;
  priority: KanbanCardPriority | null;
  archived: boolean;
  // e.g. "2026-12-04T15:30:00.123456"
  archivedAt: string | null;
  position: null;
  kanbanColumnId: null;
  tags: Tag[];
};

// Mirrors PomodoroDto from the backend. Every user has at most one timer.
export type PomodoroDto = {
  kind: "FOCUS" | "BREAK";
  status: "RUNNING" | "PAUSED" | "ACKNOWLEDGED";
  // Set only while RUNNING (kept after an acknowledge, cleared by a reset). An Instant with a time zone, e.g. "2026-11-05T14:07:00Z".
  expires_at: string | null;
  // Set only while PAUSED: how much time was left when the session was paused.
  remaining_ms: number | null;
};

// Mirrors StatisticsDto from the backend (GET /core-service/statistics).
// Percentages are 0-100 rounded to one decimal place.
export type Statistics = {
  flashcards: FlashcardStatistics;
  kanban: KanbanStatistics;
  calendar: CalendarStatistics;
  notes: NoteStatistics;
  tags: TagStatistics;
};

export type FlashcardSummary = {
  flashcardId: number;
  deckId: number;
  deckTitle: string;
  front: string;
  correctAnswers: number;
  incorrectAnswers: number;
};

export type FlashcardStatistics = {
  deckCount: number;
  flashcardCount: number;
  neverAnsweredCount: number;
  decks: {
    deckId: number;
    title: string;
    flashcardCount: number;
    correctAnswers: number;
    incorrectAnswers: number;
    // null when no flashcard of the deck was answered yet.
    correctPercent: number | null;
  }[];
  // null when no flashcard has a wrong answer yet.
  mostProblematicFlashcard: FlashcardSummary | null;
  neverAnsweredFlashcards: FlashcardSummary[];
};

// Only cards that are not archived are counted.
export type KanbanStatistics = {
  boardCount: number;
  cardCount: number;
  overdueCardCount: number;
  cardsByPriority: { high: number; medium: number; low: number; none: number };
  // Sum over the columns that have a WIP limit, e.g. 5 cards / limit 3.
  cardsInLimitedColumns: number;
  totalWipLimit: number;
  boards: {
    boardId: number;
    title: string;
    cardCount: number;
    overdueCardCount: number;
    columns: {
      columnId: number;
      title: string;
      cardCount: number;
      // null when the column has no WIP limit.
      wipLimit: number | null;
      overWipLimit: boolean;
    }[];
  }[];
  overdueCards: {
    cardId: number;
    title: string;
    // Local date-time without a timezone, e.g. "2026-11-05T18:00:00".
    deadline: string;
    boardId: number;
    boardTitle: string;
    columnTitle: string;
  }[];
};

export type DayOfWeek = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";

// Average number of events on each day of the week in [from, to), dates like "2026-11-25".
export type WeekdayAverages = {
  from: string;
  to: string;
  averageEventsPerDay: Record<DayOfWeek, number>;
};

export type CalendarStatistics = {
  eventCountNextSixMonths: number;
  nextSixMonths: WeekdayAverages;
  thisWeek: WeekdayAverages;
  nextWeek: WeekdayAverages;
};

export type NoteStatistics = {
  noteCount: number;
  // Average number of characters in a note body.
  averageBodyLength: number;
};

export type TagUsage = {
  tagId: number;
  name: string;
  noteCount: number;
  kanbanCardCount: number;
  calendarEventCount: number;
  totalCount: number;
  percentOfAllUsages: number;
};

export type TagStatistics = {
  totalUsages: number;
  // All tags of the user, most used first.
  tags: TagUsage[];
  // Up to 3 most used tags that are used at least once.
  topTags: TagUsage[];
};
