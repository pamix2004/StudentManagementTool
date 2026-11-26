"use client";

import { KeyboardEvent, SubmitEvent, useState, useTransition } from "react";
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
import type { Note, Tag } from "@/lib/types";
import { createNoteAction, updateNotePositionAction } from "@/app/notes/actions";
import NoteDetails, { type NoteTextChanges } from "@/components/features/NoteDetails";
import TagFilter from "@/components/ui/TagFilter";
import { matchesTagFilter } from "@/lib/tagFilter";

// Fractional index keys must be compared by code point, localeCompare would break the order.
function byPosition(a: Note, b: Note) {
  if (a.position < b.position) return -1;
  if (a.position > b.position) return 1;
  return 0;
}

// Sorted by name, the same order the backend uses for the tags of a note.
function byName(a: Tag, b: Tag): number {
  return a.name.localeCompare(b.name);
}

function SortableNote({ note, onOpen }: { note: Note; onOpen: (noteId: number) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: note.id,
  });

  // On the keyboard Enter opens the note and Space picks it up for dragging. During a keyboard
  // drag Enter drops the note, so it is passed on to dnd-kit then instead.
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Enter" && !isDragging) {
      event.preventDefault();
      onOpen(note.id);
      return;
    }
    if (listeners !== undefined && listeners.onKeyDown !== undefined) {
      listeners.onKeyDown(event);
    }
  }

  let stateClass: string;
  if (isDragging) {
    stateClass = "relative z-10 border-accent shadow-md";
  } else {
    stateClass = "border-peach hover:border-accent/50 hover:shadow-sm";
  }

  let tagsRow = null;
  if (note.tags.length > 0) {
    tagsRow = (
      <ul className="mt-2 flex flex-wrap gap-1">
        {note.tags.map(function (tag) {
          return (
            <li key={tag.id} className="rounded border border-peach bg-cream px-1.5 py-0.5 text-xs text-stone-600">
              {tag.name}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    // A click opens the note. dnd-kit swallows the click that ends a drag, so dropping a note does not open it.
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(note.id)}
      onKeyDown={handleKeyDown}
      className={`flex cursor-grab flex-col rounded-md border bg-sand p-3 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-accent active:cursor-grabbing ${stateClass}`}
    >
      <div className="mb-2 flex items-start justify-between gap-2">
        <h2 className="min-w-0 wrap-break-word text-sm font-semibold text-stone-800">{note.title}</h2>
        <span className="shrink-0 rounded border border-peach bg-cream px-1.5 py-0.5 font-mono text-xs text-stone-600">
          {note.position}
        </span>
      </div>
      {/* Long notes are shortened here, the dialog shows the full text. */}
      <p className="line-clamp-6 whitespace-pre-line wrap-break-word text-sm text-stone-800">{note.body}</p>
      {tagsRow}
    </div>
  );
}

// allTags: all tags of the user for the tag filter, null when they could not be loaded.
export default function NotesGrid({ notes, allTags }: { notes: Note[]; allTags: Tag[] | null }) {
  const [orderedNotes, setOrderedNotes] = useState(() => [...notes].sort(byPosition));
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [isAdding, startAdding] = useTransition();
  const [orderError, setOrderError] = useState<string | null>(null);
  // The note shown in the details dialog. Only the id is kept, so the dialog always shows the current note.
  const [openNoteId, setOpenNoteId] = useState<number | null>(null);
  // Tags chosen in the tag filter. Empty means all notes are shown.
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  // Notes hidden by the tag filter stay in orderedNotes, so they keep their positions. Only the visible
  // notes are drawn and can be dragged. handleDragEnd works on the full list, so a dragged note gets a
  // position between its neighbours there and the hidden notes keep their place.
  const visibleNotes: Note[] = [];
  for (const note of orderedNotes) {
    if (matchesTagFilter(note.tags, selectedTagIds)) {
      visibleNotes.push(note);
    }
  }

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

  // Adds or removes a single tag on the note shown in the dialog. Only that one tag is changed (not the whole
  // list replaced), so when two quick clicks are saved at the same time, undoing one of them keeps the other.
  // setOrderedNotes is given a function so it works on the newest notes, even if a drag changed them in the meantime.
  function handleAddNoteTag(noteId: number, tag: Tag): void {
    setOrderedNotes(function (current: Note[]): Note[] {
      const updatedNotes: Note[] = [];
      for (const note of current) {
        if (note.id !== noteId) {
          updatedNotes.push(note);
          continue;
        }

        const newTags: Tag[] = [];
        for (const existingTag of note.tags) {
          if (existingTag.id !== tag.id) {
            newTags.push(existingTag);
          }
        }
        newTags.push(tag);
        newTags.sort(byName);
        // { ...note, tags: newTags } is a copy of the note with a new tags list. React only notices the change
        // when the state contains a new object.
        updatedNotes.push({ ...note, tags: newTags });
      }
      return updatedNotes;
    });
  }

  function handleRemoveNoteTag(noteId: number, tagId: number): void {
    setOrderedNotes(function (current: Note[]): Note[] {
      const updatedNotes: Note[] = [];
      for (const note of current) {
        if (note.id !== noteId) {
          updatedNotes.push(note);
          continue;
        }

        const newTags: Tag[] = [];
        for (const existingTag of note.tags) {
          if (existingTag.id !== tagId) {
            newTags.push(existingTag);
          }
        }
        updatedNotes.push({ ...note, tags: newTags });
      }
      return updatedNotes;
    });
  }

  // Called by the details dialog after the backend deleted the note: removes it from the grid
  // and closes the dialog, which would otherwise show a note that no longer exists.
  function handleNoteDeleted(noteId: number): void {
    setOrderedNotes(function (current: Note[]): Note[] {
      const remainingNotes: Note[] = [];
      for (const note of current) {
        if (note.id !== noteId) {
          remainingNotes.push(note);
        }
      }
      return remainingNotes;
    });
    setOpenNoteId(null);
  }

  function findOpenNote(): Note | null {
    if (openNoteId === null) {
      return null;
    }
    for (const note of orderedNotes) {
      if (note.id === openNoteId) {
        return note;
      }
    }
    return null;
  }

  // Rendered outside the grid, so pressing the mouse inside the dialog cannot start dragging a note.
  const openNote = findOpenNote();
  let noteDialog = null;
  if (openNote !== null) {
    noteDialog = (
      <NoteDetails
        note={openNote}
        onTextChange={handleTextChange}
        onAddTag={handleAddNoteTag}
        onRemoveTag={handleRemoveNoteTag}
        onDeleted={handleNoteDeleted}
        onClose={() => setOpenNoteId(null)}
      />
    );
  }

  let emptyMessage = null;
  if (orderedNotes.length === 0) {
    emptyMessage = <p className="text-center text-stone-500">No notes yet.</p>;
  } else if (visibleNotes.length === 0) {
    emptyMessage = <p className="text-center text-stone-500">No notes have the selected tags.</p>;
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
      <div className="mb-3">
        <TagFilter
          tags={allTags}
          selectedTagIds={selectedTagIds}
          onChange={setSelectedTagIds}
          shownCount={visibleNotes.length}
          totalCount={orderedNotes.length}
          itemName="notes"
        />
      </div>
      {emptyMessage}
      <DndContext id="notes-grid" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={visibleNotes.map((n) => n.id)} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {visibleNotes.map((note) => (
              <SortableNote key={note.id} note={note} onOpen={setOpenNoteId} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      {noteDialog}
    </>
  );
}
