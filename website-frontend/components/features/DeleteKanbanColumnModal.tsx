"use client";

// Client component because it keeps the deleting state and the error message.

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import { deleteKanbanColumnAction } from "@/app/kanban-module/[kanbanId]/actions";
import type { DeleteKanbanColumnResult } from "@/lib/api/kanbanColumns";
import type { KanbanColumn } from "@/lib/types";

const secondaryButtonClass =
  "rounded-md border border-peach bg-sand px-2.5 py-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "rounded-md bg-accent px-2.5 py-1 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

// Asks the user to confirm before the column and all of its cards are deleted.
export default function DeleteKanbanColumnModal({
  column,
  cardCount,
  onDeleted,
  onClose,
}: {
  column: KanbanColumn;
  // How many cards the column has, so the user knows how many cards are deleted with it.
  cardCount: number;
  // Called after the backend deleted the column. The parent removes it and its cards from the board.
  onDeleted: (columnId: number) => void;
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
    let result: DeleteKanbanColumnResult;
    try {
      result = await deleteKanbanColumnAction(column.id);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not delete the column. Please try again." };
    }

    if (!result.ok) {
      setError(result.message);
      setDeleting(false);
      return;
    }
    // The parent closes this modal, so "deleting" stays true until then.
    onDeleted(column.id);
  }

  let deleteLabel: string;
  if (deleting) {
    deleteLabel = "Deleting...";
  } else {
    deleteLabel = "Delete column";
  }

  let cardsText: string;
  if (cardCount === 0) {
    cardsText = "The column has no cards.";
  } else if (cardCount === 1) {
    cardsText = "Its 1 card will be deleted too.";
  } else {
    cardsText = `All of its ${cardCount} cards will be deleted too.`;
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
    <Modal titleId="delete-kanban-column-title" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <h2 id="delete-kanban-column-title" className="text-lg font-semibold text-stone-800">
          Delete column
        </h2>

        {errorMessage}

        <p className="wrap-break-word text-sm text-stone-600">
          Delete the column <span className="font-medium text-stone-800">{column.title}</span>? {cardsText} This
          cannot be undone. Archived cards are not in any column, so they stay in the archive.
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
