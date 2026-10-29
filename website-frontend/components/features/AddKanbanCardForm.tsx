"use client";

import { SubmitEvent, useState, useTransition } from "react";
import { generateKeyBetween } from "fractional-indexing";
import type { KanbanCard, KanbanCardPriority } from "@/lib/types";
import { createKanbanCardAction } from "@/app/kanban-module/[kanbanId]/actions";

const inputClass =
  "rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 focus:border-accent focus:outline-none transition-colors duration-200";

// The "Add card" button at the bottom of a column. Clicking it opens a small form in its place.
export default function AddKanbanCardForm({
  columnId,
  lastPosition,
  onAdded,
}: {
  columnId: number;
  // Position of the last card in the column, the new card is placed after it.
  lastPosition: string | null;
  onAdded: (card: KanbanCard) => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState<KanbanCardPriority | "">("");
  const [error, setError] = useState<string | null>(null);
  const [isAdding, startAdding] = useTransition();

  function close() {
    setOpen(false);
    setTitle("");
    setDescription("");
    setDeadline("");
    setPriority("");
    setError(null);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;

    const position = generateKeyBetween(lastPosition, null);

    startAdding(async () => {
      const result = await createKanbanCardAction({
        kanbanColumnId: columnId,
        title,
        description: description || null,
        // The datetime-local input gives "2026-11-05T18:00", the backend LocalDateTime also expects seconds.
        deadline: deadline ? `${deadline}:00` : null,
        priority: priority || null,
        position,
      });
      if (!result.ok) {
        setError(result.message);
        return;
      }
      // Use the card returned by the backend, so it has the real database id.
      onAdded(result.card);
      close();
    });
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mx-3 mb-3 rounded-md px-2 py-1.5 text-left text-sm text-stone-600 transition-colors duration-200 hover:bg-peach hover:text-stone-800"
      >
        + Add card
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 border-t border-peach p-3">
      {error && (
        <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
          {error}
        </p>
      )}
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") close();
        }}
        placeholder="Card title"
        maxLength={255}
        autoFocus
        aria-label="Card title"
        className={inputClass}
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description (optional)"
        rows={2}
        aria-label="Description"
        className={`${inputClass} resize-y`}
      />
      <label className="flex flex-col gap-1 text-xs text-stone-600">
        Deadline (optional)
        <input
          type="datetime-local"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs text-stone-600">
        Priority
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as KanbanCardPriority | "")}
          className={inputClass}
        >
          <option value="">None</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={close}
          disabled={isAdding}
          className="rounded-md border border-peach bg-sand px-2.5 py-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!title.trim() || isAdding}
          className="rounded-md bg-accent px-2.5 py-1 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isAdding ? "Adding..." : "Add card"}
        </button>
      </div>
    </form>
  );
}
