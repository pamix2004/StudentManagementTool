"use client";

import { FormEvent, useState } from "react";
import Modal from "@/components/ui/Modal";

export type NewCalendarEvent = { title: string; description: string };

const inputClass =
  "rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 focus:border-accent focus:outline-none transition-colors duration-200";

// Dialog for a new calendar event. The time comes from the range the user selected
// on the calendar, so the form only asks for a title and a description.
export default function AddCalendarEventModal({
  timeLabel,
  onAdd,
  onClose,
}: {
  // The selected time range, already formatted for display.
  timeLabel: string;
  // Saves the event. Resolves to an error message, or to null when saving worked.
  onAdd: (event: NewCalendarEvent) => Promise<string | null>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  // True while the request is running, so the event cannot be submitted twice.
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) {
      return;
    }
    const trimmedTitle = title.trim();
    if (trimmedTitle.length === 0) {
      setError("The event needs a title.");
      return;
    }

    setSaving(true);
    setError(null);
    const errorMessage = await onAdd({ title: trimmedTitle, description: description.trim() });
    // On success the parent closes the modal, so the state only has to be updated after an error.
    if (errorMessage !== null) {
      setError(errorMessage);
      setSaving(false);
    }
  }

  let submitLabel: string;
  if (saving) {
    submitLabel = "Saving...";
  } else {
    submitLabel = "Add event";
  }

  return (
    <Modal titleId="add-calendar-event-title" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div>
          <h2 id="add-calendar-event-title" className="text-lg font-semibold text-stone-800">
            New event
          </h2>
          <p className="text-sm text-stone-600">{timeLabel}</p>
        </div>

        {error && (
          <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
            {error}
          </p>
        )}

        <label className="flex flex-col gap-1 text-sm text-stone-600">
          Title
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={255}
            autoFocus
            placeholder="e.g. Study for the exam"
            className={inputClass}
          />
        </label>

        <label className="flex flex-col gap-1 text-sm text-stone-600">
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Optional"
            className={`${inputClass} resize-y`}
          />
        </label>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-peach bg-sand px-2.5 py-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-accent px-2.5 py-1 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </Modal>
  );
}
