"use client";

import { SubmitEvent, useState, useTransition } from "react";
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { generateKeyBetween } from "fractional-indexing";
import type { Note } from "@/lib/types";
import { createNoteAction } from "@/app/notes/actions";

// Fractional index keys must be compared by code point, localeCompare would break the order.
function byPosition(a: Note, b: Note) {
  if (a.position < b.position) return -1;
  if (a.position > b.position) return 1;
  return 0;
}

function SortableNote({ note }: { note: Note }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: note.id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      className={`flex cursor-grab flex-col rounded-md border bg-sand p-3 transition-colors duration-200 active:cursor-grabbing ${
        isDragging ? "relative z-10 border-accent shadow-md" : "border-peach hover:shadow-sm"
      }`}
    >
      <div className="mb-2 flex justify-end">
        <span className="shrink-0 rounded border border-peach bg-cream px-1.5 py-0.5 font-mono text-xs text-stone-600">
          {note.position}
        </span>
      </div>
      <p className="whitespace-pre-line text-sm text-stone-800">{note.body}</p>
    </div>
  );
}

export default function NotesGrid({ notes }: { notes: Note[] }) {
  const [orderedNotes, setOrderedNotes] = useState(() => [...notes].sort(byPosition));
  const [body, setBody] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [isAdding, startAdding] = useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setOrderedNotes((current) => {
      const oldIndex = current.findIndex((n) => n.id === active.id);
      const newIndex = current.findIndex((n) => n.id === over.id);
      const moved = arrayMove(current, oldIndex, newIndex);

      // Only the dragged note gets a new key, placed between its new neighbours.
      const before = moved[newIndex - 1]?.position ?? null;
      const after = moved[newIndex + 1]?.position ?? null;
      moved[newIndex] = { ...moved[newIndex], position: generateKeyBetween(before, after) };

      return moved;
    });
  }

  function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim()) return;

    // New notes go to the top, so their key is placed before the current first note.
    const position = generateKeyBetween(null, orderedNotes[0]?.position ?? null);

    startAdding(async () => {
      const result = await createNoteAction(body, position);
      if (!result.ok) {
        setAddError(result.message);
        return;
      }
      // Use the note returned by the backend, so it has the real database id.
      setOrderedNotes((current) => [result.note, ...current]);
      setBody("");
      setAddError(null);
    });
  }

  return (
    <>
      <form
        onSubmit={handleAdd}
        className="mx-auto mb-6 flex max-w-xl flex-col gap-2 rounded-md border border-peach bg-sand p-3"
      >
        {addError && (
          <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
            {addError}
          </p>
        )}
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Take a note..."
          rows={3}
          className="resize-y rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 focus:border-accent focus:outline-none transition-colors duration-200"
        />
        <button
          type="submit"
          disabled={!body.trim() || isAdding}
          className="self-end rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isAdding ? "Adding..." : "Add note"}
        </button>
      </form>
      {orderedNotes.length === 0 && <p className="text-center text-stone-500">No notes yet.</p>}
      <DndContext id="notes-grid" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={orderedNotes.map((n) => n.id)} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {orderedNotes.map((note) => (
              <SortableNote key={note.id} note={note} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </>
  );
}
