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
  id:number,
  title:string
}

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

export type KanbanCard = {
  id: number;
  title: string;
  description: string | null;
  // Local date-time without a timezone, e.g. "2026-11-05T18:00:00".
  deadline: string | null;
  priority: KanbanCardPriority | null;
  archived: boolean;
  // Fractional index key, cards are ordered by it inside their column.
  position: string;
  kanbanColumnId: number;
  // Sorted by name by the backend.
  tags: Tag[];
};
