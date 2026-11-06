"use client";

// Client component because it keeps the typed title, the saving state and the error message.

import { SubmitEvent, useState } from "react";
import Modal from "@/components/ui/Modal";
import { createDeckAction } from "@/app/flashcards/actions";
import type { CreateDeckResult } from "@/lib/api/decks";
import type { Deck } from "@/lib/types";

// Same limit as the title column in the backend.
const MAX_TITLE_LENGTH = 255;

const inputClass =
  "rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 transition-colors duration-200 focus:border-accent focus:outline-none";
const secondaryButtonClass =
  "rounded-md border border-peach bg-cream px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

export default function CreateDeckModal({
  onCreated,
  onClose,
}: {
  // Called with the deck returned by the backend. The parent closes the modal.
  onCreated: (deck: Deck) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  // True while the request is running, so the deck cannot be created twice.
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
    if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      setError(`The title can be at most ${MAX_TITLE_LENGTH} characters long.`);
      return;
    }

    setSaving(true);
    setError(null);
    let result: CreateDeckResult;
    try {
      result = await createDeckAction(trimmedTitle);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not create the deck. Please try again." };
    }

    if (!result.ok) {
      setError(result.message);
      setSaving(false);
      return;
    }
    // Use the deck returned by the backend, so it has the real database id.
    onCreated(result.deck);
  }

  let submitLabel: string;
  if (saving) {
    submitLabel = "Creating...";
  } else {
    submitLabel = "Create deck";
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
    <Modal titleId="create-deck-title" onClose={onClose}>
      {/* noValidate turns off the browser's own popups, the checks in handleSubmit show the messages instead. */}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        <h2 id="create-deck-title" className="text-lg font-semibold text-stone-800">
          New deck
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
            placeholder="e.g. Spanish vocabulary"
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
