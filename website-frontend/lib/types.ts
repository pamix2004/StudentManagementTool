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
