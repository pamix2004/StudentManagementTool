"use client";

// Client component because it keeps the typed title, the saving state and the error message.

import { SubmitEvent, useState } from "react";
import Modal from "@/components/ui/Modal";
import { createKanbanBoardAction } from "@/app/kanban-module/actions";
import type { CreateKanbanBoardResult } from "@/lib/api/kanbanBoards";

// Same limit as the title column in the backend.
const MAX_TITLE_LENGTH = 255;

const inputClass =
  "rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 transition-colors duration-200 focus:border-accent focus:outline-none";
const secondaryButtonClass =
  "rounded-md border border-peach bg-cream px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

export default function CreateKanbanBoardModal({
  onCreated,
  onClose,
}: {
  // Called after the backend created the board. The parent closes the modal.
  onCreated: () => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  // True while the request is running, so the board cannot be created twice.
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (saving) {
      return;
    }

    const trimmedTitle = title.trim();
    if (trimmedTitle === "") {
      setError("The board needs a title.");
      return;
    }

    setSaving(true);
    setError(null);
    let result: CreateKanbanBoardResult;
    try {
      result = await createKanbanBoardAction(trimmedTitle);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not create the board. Please try again." };
    }

    if (!result.ok) {
      setError(result.message);
      setSaving(false);
      return;
    }
    // "saving" stays true, so the buttons stay disabled until the parent closes the modal.
    onCreated();
  }

  let submitLabel: string;
  if (saving) {
    submitLabel = "Creating...";
  } else {
    submitLabel = "Create board";
  }

  let errorMessage = null;
  if (error !== null) {
    errorMessage = (
      <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
        {error}
      </p>
    );
  }

  return (
    <Modal titleId="create-kanban-board-title" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <h2 id="create-kanban-board-title" className="text-lg font-semibold text-stone-800">
          New board
        </h2>

        {errorMessage}

        <label className="flex flex-col gap-1 text-sm text-stone-600">
          Title
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={MAX_TITLE_LENGTH}
            placeholder="e.g. Thesis"
            autoFocus
            className={inputClass}
          />
        </label>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className={secondaryButtonClass}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={primaryButtonClass}>
            {submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
