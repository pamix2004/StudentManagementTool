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
