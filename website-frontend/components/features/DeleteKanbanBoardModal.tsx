"use client";

// Client component because it keeps the deleting state and the error message.

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import { deleteKanbanBoardAction } from "@/app/kanban-module/actions";
import type { DeleteKanbanBoardResult } from "@/lib/api/kanbanBoards";
import type { KanbanBoard } from "@/lib/types";

const secondaryButtonClass =
  "rounded-md border border-peach bg-cream px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

// Asks the user to confirm before the board and all of its columns and cards are deleted.
export default function DeleteKanbanBoardModal({
  board,
  onDeleted,
  onClose,
}: {
  board: KanbanBoard;
  // Called after the backend deleted the board. The parent closes the modal.
  onDeleted: () => void;
  onClose: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  // True while the request is running, so the request is not sent twice.
  const [deleting, setDeleting] = useState(false);

  async function handleDelete(): Promise<void> {
    if (deleting) {
      return;
    }

    setDeleting(true);
    setError(null);
    let result: DeleteKanbanBoardResult;
    try {
      result = await deleteKanbanBoardAction(board.id);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not delete the board. Please try again." };
    }

    if (!result.ok) {
      setError(result.message);
      setDeleting(false);
      return;
    }
    // "deleting" stays true, so the buttons stay disabled until the parent closes the modal.
    onDeleted();
  }

  let deleteLabel: string;
  if (deleting) {
    deleteLabel = "Deleting...";
  } else {
    deleteLabel = "Delete board";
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
    <Modal titleId="delete-kanban-board-title" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <h2 id="delete-kanban-board-title" className="text-lg font-semibold text-stone-800">
          Delete board
        </h2>

        {errorMessage}

        <p className="wrap-break-word text-sm text-stone-600">
          Delete <span className="font-medium text-stone-800">{board.title}</span> with all of its columns and cards?
          This cannot be undone.
        </p>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={deleting} autoFocus className={secondaryButtonClass}>
            Cancel
          </button>
          <button type="button" onClick={handleDelete} disabled={deleting} className={primaryButtonClass}>
            {deleteLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
