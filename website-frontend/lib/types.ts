export type Note = {
  id: number;
  title: string;
  body: string;
  position: string;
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

// Returned by POST /core-service/pomodoro. expires_at is an Instant with a time zone, e.g. "2026-11-05T14:07:00Z".
export type PomodoroDto = {
  expires_at: string;
};
