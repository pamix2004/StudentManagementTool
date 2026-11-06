"use client";

// Client component because it keeps the typed text, the saving state and the error message.

import { SubmitEvent, useState } from "react";
import Modal from "@/components/ui/Modal";
import { createFlashcardAction } from "@/app/flashcards/[deckId]/actions";
import type { CreateFlashcardResult } from "@/lib/api/flashcards";
import type { Flashcard } from "@/lib/types";

// Same limit as in the backend.
const MAX_SIDE_LENGTH = 10000;

const inputClass =
  "rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 transition-colors duration-200 focus:border-accent focus:outline-none";
const secondaryButtonClass =
  "rounded-md border border-peach bg-cream px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

export default function CreateFlashcardModal({
  deckId,
  onCreated,
  onClose,
}: {
  deckId: number;
  // Called with the flashcard returned by the backend. The parent closes the modal.
  onCreated: (flashcard: Flashcard) => void;
  onClose: () => void;
}) {
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [error, setError] = useState<string | null>(null);
  // True while the request is running, so the flashcard cannot be created twice.
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (saving) {
      return;
    }

    const trimmedFront = front.trim();
    const trimmedBack = back.trim();
    if (trimmedFront === "") {
      setError("The front of the flashcard needs some text.");
      return;
    }
    if (trimmedBack === "") {
      setError("The back of the flashcard needs some text.");
      return;
    }

    setSaving(true);
    setError(null);
    let result: CreateFlashcardResult;
    try {
      result = await createFlashcardAction(deckId, trimmedFront, trimmedBack);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not create the flashcard. Please try again." };
    }

    if (!result.ok) {
      setError(result.message);
      setSaving(false);
      return;
    }
    // Use the flashcard returned by the backend, so it has the real database id.
    onCreated(result.flashcard);
  }

  let submitLabel: string;
  if (saving) {
    submitLabel = "Creating...";
  } else {
    submitLabel = "Create flashcard";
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
    <Modal titleId="create-flashcard-title" onClose={onClose}>
      {/* noValidate turns off the browser's own popups, the checks in handleSubmit show the messages instead. */}
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        <h2 id="create-flashcard-title" className="text-lg font-semibold text-stone-800">
          New flashcard
        </h2>

        {errorMessage}

        <label className="flex flex-col gap-1 text-sm text-stone-600">
          Front
          <textarea
            value={front}
            onChange={(e) => setFront(e.target.value)}
            maxLength={MAX_SIDE_LENGTH}
            required
            autoFocus
            rows={3}
            placeholder="e.g. el perro"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm text-stone-600">
          Back
          <textarea
            value={back}
            onChange={(e) => setBack(e.target.value)}
            maxLength={MAX_SIDE_LENGTH}
            required
            rows={3}
            placeholder="e.g. the dog"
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
