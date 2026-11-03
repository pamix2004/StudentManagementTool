"use client";

import { FormEvent, useEffect, useState } from "react";
import Modal from "@/components/ui/Modal";
import { getTagsAction } from "@/app/calendar/actions";
import type { GetTagsResult } from "@/lib/api/tags";
import type { Tag } from "@/lib/types";

export type NewCalendarEvent = { title: string; description: string; tagIds: number[] };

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
  // The user's tags, offered as suggestions below the description.
  const [tags, setTags] = useState<Tag[]>([]);
  const [tagsLoading, setTagsLoading] = useState(true);
  const [tagsError, setTagsError] = useState<string | null>(null);
  // Ids of the tags the user clicked on.
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  // Loads the tags once when the modal opens, so tags created in the meantime are included.
  // The empty dependency list means it does not run again while the modal stays open.
  useEffect(function () {
    // Set when the modal closes before the response arrives (or when React runs the effect
    // twice in development), so the result of that request is ignored.
    let cancelled = false;

    async function loadTags() {
      let result: GetTagsResult;
      try {
        result = await getTagsAction();
      } catch {
        // The action itself failed, e.g. the Next.js server cannot be reached.
        result = { ok: false, message: "Could not load tags. Please try again." };
      }
      if (cancelled) {
        return;
      }

      if (result.ok) {
        setTags(result.tags);
      } else {
        setTagsError(result.message);
      }
      setTagsLoading(false);
    }

    loadTags();
    return function () {
      cancelled = true;
    };
  }, []);

  function toggleTag(tagId: number) {
    const updated: number[] = [];
    let wasSelected = false;
    for (const id of selectedTagIds) {
      if (id === tagId) {
        wasSelected = true;
      } else {
        updated.push(id);
      }
    }
    if (!wasSelected) {
      updated.push(tagId);
    }
    setSelectedTagIds(updated);
  }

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
    const errorMessage = await onAdd({
      title: trimmedTitle,
      description: description.trim(),
      tagIds: selectedTagIds,
    });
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

  let tagsContent;
  if (tagsLoading) {
    tagsContent = <p className="text-sm text-stone-500">Loading tags...</p>;
  } else if (tagsError !== null) {
    tagsContent = <p className="text-sm text-red-700">{tagsError}</p>;
  } else if (tags.length === 0) {
    tagsContent = <p className="text-sm text-stone-500">You have no tags yet.</p>;
  } else {
    tagsContent = (
      <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
        {tags.map(function (tag) {
          const selected = selectedTagIds.includes(tag.id);
          let chipClass: string;
          if (selected) {
            chipClass = "border-accent bg-accent text-white hover:bg-accent-hover";
          } else {
            chipClass = "border-peach bg-sand text-stone-800 hover:bg-peach";
          }
          return (
            <button
              key={tag.id}
              type="button"
              onClick={() => toggleTag(tag.id)}
              // Tells screen readers whether the tag is currently selected.
              aria-pressed={selected}
              className={`rounded-md border px-2 py-0.5 text-sm transition-colors duration-200 ${chipClass}`}
            >
              {tag.name}
            </button>
          );
        })}
      </div>
    );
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

        {/* A fieldset groups the tag buttons under one label for screen readers. */}
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1 text-sm text-stone-600">Tags</legend>
          {tagsContent}
        </fieldset>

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
