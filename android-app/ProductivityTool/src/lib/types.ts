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
