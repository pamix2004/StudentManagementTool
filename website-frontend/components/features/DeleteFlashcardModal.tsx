"use client";

// Client component because it keeps the deleting state and the error message.

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import { deleteFlashcardAction } from "@/app/flashcards/[deckId]/actions";
import type { DeleteFlashcardResult } from "@/lib/api/flashcards";
import type { Flashcard } from "@/lib/types";

const secondaryButtonClass =
  "rounded-md border border-peach bg-cream px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

// Asks the user to confirm before a flashcard is deleted.
export default function DeleteFlashcardModal({
  flashcard,
  onDeleted,
  onClose,
}: {
  flashcard: Flashcard;
  // Called with the id of the deleted flashcard. The parent removes it from the list and closes the modal.
  onDeleted: (flashcardId: number) => void;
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
    let result: DeleteFlashcardResult;
    try {
      result = await deleteFlashcardAction(flashcard.deckId, flashcard.id);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not delete the flashcard. Please try again." };
    }

    if (!result.ok) {
      setError(result.message);
      setDeleting(false);
      return;
    }
    onDeleted(flashcard.id);
  }

  let deleteLabel: string;
  if (deleting) {
    deleteLabel = "Deleting...";
  } else {
    deleteLabel = "Delete flashcard";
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
    <Modal titleId="delete-flashcard-title" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <h2 id="delete-flashcard-title" className="text-lg font-semibold text-stone-800">
          Delete flashcard
        </h2>

        {errorMessage}

        <p className="text-sm text-stone-600">Are you sure you want to delete this flashcard? This cannot be undone.</p>

        {/* The front of the card, so the user can see which one is being deleted. Long text is cut after 3 lines. */}
        <p className="line-clamp-3 whitespace-pre-wrap break-words rounded border border-peach bg-sand px-2 py-1.5 text-sm text-stone-800">
          {flashcard.front}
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
