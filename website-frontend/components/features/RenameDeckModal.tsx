"use client";

// Client component because it keeps the typed title, the saving state and the error message.

import { SubmitEvent, useState } from "react";
import Modal from "@/components/ui/Modal";
import { updateDeckAction } from "@/app/flashcards/actions";
import type { UpdateDeckResult } from "@/lib/api/decks";
import type { Deck } from "@/lib/types";

// Same limit as the title column in the backend.
const MAX_TITLE_LENGTH = 255;

const inputClass =
  "rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 transition-colors duration-200 focus:border-accent focus:outline-none";
const secondaryButtonClass =
  "rounded-md border border-peach bg-cream px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

export default function RenameDeckModal({
  deck,
  onSaved,
  onClose,
}: {
  deck: Deck;
  // Called with the deck returned by the backend. The parent closes the modal.
  onSaved: (deck: Deck) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(deck.title);
  const [error, setError] = useState<string | null>(null);
  // True while the request is running, so the form cannot be submitted twice.
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (saving) {
      return;
    }

    const trimmedTitle = title.trim();
    if (trimmedTitle === "") {
      setError("The deck needs a title.");
      return;
    }
    // Nothing changed, so there is no need to call the backend.
    if (trimmedTitle === deck.title) {
      onClose();
      return;
    }

    setSaving(true);
    setError(null);
    let result: UpdateDeckResult;
    try {
      result = await updateDeckAction(deck.id, trimmedTitle);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not rename the deck. Please try again." };
    }

    if (!result.ok) {
      setError(result.message);
      setSaving(false);
      return;
    }
    onSaved(result.deck);
  }

  let submitLabel: string;
  if (saving) {
    submitLabel = "Saving...";
  } else {
    submitLabel = "Save";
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
    <Modal titleId="rename-deck-title" onClose={onClose}>
      {/* noValidate turns off the browser's own popups, the checks in handleSubmit show the messages instead. */}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        <h2 id="rename-deck-title" className="text-lg font-semibold text-stone-800">
          Rename deck
        </h2>

        {errorMessage}

        <label className="flex flex-col gap-1 text-sm text-stone-600">
          Title
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={MAX_TITLE_LENGTH}
            required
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
