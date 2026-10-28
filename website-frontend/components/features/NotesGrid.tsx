"use client";

import { KeyboardEvent, SubmitEvent, useRef, useState, useTransition } from "react";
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
import {
  createNoteAction,
  updateNoteBodyAction,
  updateNotePositionAction,
  updateNoteTitleAction,
} from "@/app/notes/actions";

// Fractional index keys must be compared by code point, localeCompare would break the order.
function byPosition(a: Note, b: Note) {
  if (a.position < b.position) return -1;
  if (a.position > b.position) return 1;
  return 0;
}

type NoteTextChanges = { title?: string; body?: string };

function SortableNote({
  note,
  onTextChange,
}: {
  note: Note;
  onTextChange: (noteId: number, changes: NoteTextChanges) => void;
}) {
  const [editing, setEditing] = useState<"title" | "body" | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Escape blurs the field too, so this tells handleBlur not to save.
  const cancelledRef = useRef(false);

  // Dragging is turned off while editing, otherwise selecting text with the mouse
  // or pressing Space in the input would start moving the card.
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: note.id,
    disabled: editing !== null,
  });

  function startEditing(field: "title" | "body") {
    setEditing(field);
    setDraft(note[field]);
    setError(null);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (event.key === "Escape") {
      cancelledRef.current = true;
      event.currentTarget.blur();
    }
    // Enter saves the title. In the body Enter adds a new line, so Ctrl/Cmd+Enter saves instead.
    if (event.key === "Enter" && (editing === "title" || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  // Saving happens on blur, so clicking outside the field also saves it.
  async function handleBlur() {
    const field = editing;
    if (!field) return;

    if (cancelledRef.current) {
      cancelledRef.current = false;
      setEditing(null);
      return;
    }

    const oldValue = note[field];
    const newValue = draft.trim();
    if (newValue === oldValue) {
      setEditing(null);
      return;
    }
    if (!newValue) {
      setError(field === "title" ? "The note needs a title." : "The note cannot be empty.");
      setEditing(null);
      return;
    }

    // Show the new text right away and save it in the background.
    setEditing(null);
    onTextChange(note.id, { [field]: newValue });

    const result =
      field === "title"
        ? await updateNoteTitleAction(note.id, newValue)
        : await updateNoteBodyAction(note.id, newValue);
    if (!result.ok) {
      setError(`${result.message} The previous text was restored.`);
      onTextChange(note.id, { [field]: oldValue });
    }
  }

  const fieldClass =
    "w-full rounded border border-accent bg-cream px-2 py-1 text-sm text-stone-800 focus:outline-none";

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
      {error && (
        <p role="alert" className="mb-2 rounded border border-red-500/40 bg-red-500/10 px-2 py-1 text-xs text-red-700">
          {error}
        </p>
      )}
      <div className="mb-2 flex items-start justify-between gap-2">
        {editing === "title" ? (
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            autoFocus
            aria-label="Note title"
            className={`${fieldClass} font-semibold`}
          />
        ) : (
          <h2
            onClick={() => startEditing("title")}
            title="Click to edit"
            className="min-w-0 cursor-text wrap-break-word rounded px-1 -mx-1 text-sm font-semibold text-stone-800 transition-colors duration-200 hover:bg-cream"
          >
            {note.title}
          </h2>
        )}
        <span className="shrink-0 rounded border border-peach bg-cream px-1.5 py-0.5 font-mono text-xs text-stone-600">
          {note.position}
        </span>
      </div>
      {editing === "body" ? (
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          autoFocus
          rows={4}
          aria-label="Note text"
          className={`${fieldClass} resize-y`}
        />
      ) : (
        <p
          onClick={() => startEditing("body")}
          title="Click to edit"
          className="cursor-text whitespace-pre-line rounded px-1 -mx-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-cream"
        >
          {note.body}
        </p>
      )}
    </div>
  );
}

export default function NotesGrid({ notes }: { notes: Note[] }) {
  const [orderedNotes, setOrderedNotes] = useState(() => [...notes].sort(byPosition));
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [isAdding, startAdding] = useTransition();
  const [orderError, setOrderError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = orderedNotes.findIndex((n) => n.id === active.id);
    const newIndex = orderedNotes.findIndex((n) => n.id === over.id);
    const moved = arrayMove(orderedNotes, oldIndex, newIndex);

    // Only the dragged note gets a new key, placed between its new neighbours.
    const dragged = moved[newIndex];
    const before = moved[newIndex - 1]?.position ?? null;
    const after = moved[newIndex + 1]?.position ?? null;
    const newPosition = generateKeyBetween(before, after);
    moved[newIndex] = { ...dragged, position: newPosition };

    // Show the new order right away and save it in the background.
    setOrderedNotes(moved);
    setOrderError(null);
    saveNotePosition(dragged.id, dragged.position, newPosition);
  }

  async function saveNotePosition(noteId: number, oldPosition: string, newPosition: string) {
    const result = await updateNotePositionAction(noteId, newPosition);
    if (result.ok) return;

    setOrderError(result.message);
    // Move the note back, unless it has been dragged again while this request was running.
    setOrderedNotes((current) =>
      current
        .map((n) => (n.id === noteId && n.position === newPosition ? { ...n, position: oldPosition } : n))
        .sort(byPosition),
    );
  }

  // Only title/body are merged, so a position changed by a drag in the meantime is kept.
  function handleTextChange(noteId: number, changes: NoteTextChanges) {
    setOrderedNotes((current) => current.map((n) => (n.id === noteId ? { ...n, ...changes } : n)));
  }

  function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !body.trim()) return;

    // New notes go to the top, so their key is placed before the current first note.
    const position = generateKeyBetween(null, orderedNotes[0]?.position ?? null);

    startAdding(async () => {
      const result = await createNoteAction(title, body, position);
      if (!result.ok) {
        setAddError(result.message);
        return;
      }
      // Use the note returned by the backend, so it has the real database id.
      setOrderedNotes((current) => [result.note, ...current]);
      setTitle("");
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
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 focus:border-accent focus:outline-none transition-colors duration-200"
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Take a note..."
          rows={3}
          className="resize-y rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 focus:border-accent focus:outline-none transition-colors duration-200"
        />
        <button
          type="submit"
          disabled={!title.trim() || !body.trim() || isAdding}
          className="self-end rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isAdding ? "Adding..." : "Add note"}
        </button>
      </form>
      {orderError && (
        <p role="alert" className="mb-3 rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
          {orderError} The note was moved back to its previous place.
        </p>
      )}
      {orderedNotes.length === 0 && <p className="text-center text-stone-500">No notes yet.</p>}
      <DndContext id="notes-grid" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={orderedNotes.map((n) => n.id)} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {orderedNotes.map((note) => (
              <SortableNote key={note.id} note={note} onTextChange={handleTextChange} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </>
  );
}
