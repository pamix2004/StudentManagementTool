"use client";

import { SubmitEvent, useState, useTransition } from "react";
import { updateKanbanBoardTitleAction } from "@/app/kanban-module/[kanbanId]/actions";

// Client component because it switches between showing the title and an edit form.
export default function KanbanBoardTitle({ kanbanBoardId, title }: { kanbanBoardId: number; title: string }) {
  const [currentTitle, setCurrentTitle] = useState(title);
  const [draft, setDraft] = useState(title);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  function startEditing() {
    setDraft(currentTitle);
    setError(null);
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setError(null);
  }

  function handleSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const newTitle = draft.trim();
    if (!newTitle) return;

    // Nothing changed, so there is no need to call the backend.
    if (newTitle === currentTitle) {
      setEditing(false);
      return;
    }

    startSaving(async () => {
      const result = await updateKanbanBoardTitleAction(kanbanBoardId, newTitle);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setCurrentTitle(result.title);
      setEditing(false);
      setError(null);
    });
  }

  if (!editing) {
    return (
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="min-w-0 break-words text-xl font-semibold text-stone-800">{currentTitle}</h1>
        <button
          type="button"
          onClick={startEditing}
          className="rounded-md border border-peach bg-sand px-2.5 py-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach"
        >
          Rename
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="mb-4 flex flex-col gap-2">
      {error && (
        <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") cancelEditing();
          }}
          maxLength={255}
          autoFocus
          aria-label="Board title"
          className="w-full max-w-md rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 transition-colors duration-200 focus:border-accent focus:outline-none sm:w-auto sm:flex-1"
        />
        <button
          type="submit"
          disabled={!draft.trim() || isSaving}
          className="rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? "Saving..." : "Save"}
        </button>
        <button
          type="button"
          onClick={cancelEditing}
          disabled={isSaving}
          className="rounded-md border border-peach bg-sand px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
