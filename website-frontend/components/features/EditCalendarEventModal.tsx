"use client";

import { FormEvent, useState } from "react";
import Modal from "@/components/ui/Modal";
import type { Tag } from "@/lib/types";

export type EditedCalendarEvent = { title: string; description: string };

const inputClass =
  "rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 focus:border-accent focus:outline-none transition-colors duration-200";

// Dialog opened by clicking an existing calendar event. Lets the user change its title and description.
// The time is changed by dragging the event on the calendar, so it is only shown here.
export default function EditCalendarEventModal({
  initialTitle,
  initialDescription,
  timeLabel,
  tags,
  onSave,
  onClose,
}: {
  initialTitle: string;
  initialDescription: string;
  // The event's time range, already formatted for display.
  timeLabel: string;
  // Tags attached to the event. Only shown here, they cannot be changed yet.
  tags: Tag[];
  // Saves the changes. Resolves to an error message, or to null when saving worked.
  onSave: (event: EditedCalendarEvent) => Promise<string | null>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [error, setError] = useState<string | null>(null);
  // True while saving, so the form cannot be submitted twice.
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
    const errorMessage = await onSave({ title: trimmedTitle, description: description.trim() });
    // On success the parent closes the modal, so the state only has to be updated after an error.
    if (errorMessage !== null) {
      setError(errorMessage);
      setSaving(false);
    }
  }

  let errorBox = null;
  if (error !== null) {
    errorBox = (
      <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
        {error}
      </p>
    );
  }

  let tagsContent;
  if (tags.length === 0) {
    tagsContent = <p className="text-sm text-stone-500">No tags.</p>;
  } else {
    tagsContent = (
      <ul className="flex flex-wrap gap-1.5">
        {tags.map(function (tag) {
          return (
            <li key={tag.id} className="rounded-md border border-peach bg-sand px-2 py-0.5 text-sm text-stone-800">
              {tag.name}
            </li>
          );
        })}
      </ul>
    );
  }

  let submitLabel: string;
  if (saving) {
    submitLabel = "Saving...";
  } else {
    submitLabel = "Save";
  }

  return (
    <Modal titleId="edit-calendar-event-title" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <div>
          <h2 id="edit-calendar-event-title" className="text-lg font-semibold text-stone-800">
            Edit event
          </h2>
          <p className="text-sm text-stone-600">{timeLabel}</p>
        </div>

        {errorBox}

        <label className="flex flex-col gap-1 text-sm text-stone-600">
          Title
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={255}
            autoFocus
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

        <div className="flex flex-col gap-1">
          <p className="text-sm text-stone-600">Tags</p>
          {tagsContent}
        </div>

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
