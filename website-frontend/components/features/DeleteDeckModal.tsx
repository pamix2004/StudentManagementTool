"use client";

// Client component because it keeps the deleting state and the error message.

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import { deleteDeckAction } from "@/app/flashcards/actions";
import type { DeleteDeckResult } from "@/lib/api/decks";
import type { Deck } from "@/lib/types";

const secondaryButtonClass =
  "rounded-md border border-peach bg-cream px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

// Asks the user to confirm before the deck and all of its flashcards are deleted.
export default function DeleteDeckModal({
  deck,
  onDeleted,
  onClose,
}: {
  deck: Deck;
  // Called after the backend deleted the deck. The parent leaves the deck page.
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
    let result: DeleteDeckResult;
    try {
      result = await deleteDeckAction(deck.id);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not delete the deck. Please try again." };
    }

    if (!result.ok) {
      setError(result.message);
      setDeleting(false);
      return;
    }
    // "deleting" stays true, so the buttons stay disabled until the page changes.
    onDeleted();
  }

  let deleteLabel: string;
  if (deleting) {
    deleteLabel = "Deleting...";
  } else {
    deleteLabel = "Delete deck";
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
    <Modal titleId="delete-deck-title" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <h2 id="delete-deck-title" className="text-lg font-semibold text-stone-800">
          Delete deck
        </h2>

        {errorMessage}

        <p className="break-words text-sm text-stone-600">
          Delete <span className="font-medium text-stone-800">{deck.title}</span> and all of its flashcards? This
          cannot be undone.
        </p>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={deleting} className={secondaryButtonClass}>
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
