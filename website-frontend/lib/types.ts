export type Note = {
  id: number;
  title: string;
  body: string;
  position: string;
  // Sorted by name by the backend.
  tags: Tag[];
};

// KanbanDto in the backend.
export type KanbanBoard = {
  id: number;
  title: string;
};

export type KanbanColumn = {
  id: number;
  title: string;
  wipLimit: number | null;
  position: string;
};

// Lowercase on purpose, the backend enum uses the same lowercase names.
export type KanbanCardPriority = "low" | "medium" | "high";

export type KanbanCard = {
  id: number;
  title: string;
  description: string | null;
  // LocalDateTime from Spring Boot, e.g. "2026-11-05T18:00:00" (no time zone).
  deadline: string | null;
  priority: KanbanCardPriority | null;
  archived: boolean;
  position: string;
  kanbanColumnId: number;
  // Sorted by name by the backend.
  tags: Tag[];
};

// Returned by both login and refreshJwtToken.
export type LoginDto = {
  refresh_token: string;
  access_token: string;
};

// Returned by POST /core-service/activateAccount.
// ACTIVATED: activated by this request, ALREADY_ACTIVATED: the account was active before.
export type AccountActivationStatus = "ACTIVATED" | "ALREADY_ACTIVATED";

export type ActivateAccountDto = {
  status: AccountActivationStatus;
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

// Mirrors TagDto from the backend. Tags belong to one user.
export type Tag = {
  id: number;
  name: string;
};

// Uppercase on purpose, the backend enums use the same names.
export type PomodoroTimerKind = "FOCUS" | "BREAK";
export type PomodoroTimerStatus = "RUNNING" | "PAUSED" | "ACKNOWLEDGED";

// Mirrors PomodoroDto from the backend. Every user has at most one timer.
export type PomodoroDto = {
  kind: PomodoroTimerKind;
  status: PomodoroTimerStatus;
  // Set only while RUNNING. An Instant with a time zone, e.g. "2026-11-05T14:07:00Z".
  expires_at: string | null;
  // Set only while PAUSED: how much time was left when the session was paused.
  remaining_ms: number | null;
};

// Mirrors DeckDto from the backend. A deck is a named group of flashcards owned by one user.
export type Deck = {
  id: number;
  title: string;
};

// Mirrors FlashcardDto from the backend. Every flashcard belongs to one deck.
export type Flashcard = {
  id: number;
  front: string;
  back: string;
  // How many times the user marked the card as known / unknown while learning.
  correctAnswers: number;
  incorrectAnswers: number;
  deckId: number;
};
