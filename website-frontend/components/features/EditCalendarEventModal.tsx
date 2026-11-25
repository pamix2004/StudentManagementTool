"use client";

import { FormEvent, useEffect, useState } from "react";
import Modal from "@/components/ui/Modal";
import { getTagsAction } from "@/app/calendar/actions";
import type { GetTagsResult } from "@/lib/api/tags";
import type { Tag } from "@/lib/types";

export type EditedCalendarEvent = { title: string; description: string };

const inputClass =
  "rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 focus:border-accent focus:outline-none transition-colors duration-200";

// Dialog opened by clicking an existing calendar event. Lets the user change its title, description and tags.
// The time is changed by dragging the event on the calendar, so it is only shown here.
// Title and description are saved with the Save button, tags are saved right away when they are added or removed.
// The Delete button asks for confirmation inside the same modal before the event is deleted.
export default function EditCalendarEventModal({
  initialTitle,
  initialDescription,
  timeLabel,
  tags,
  onSave,
  onAddTag,
  onRemoveTag,
  onDelete,
  onClose,
}: {
  initialTitle: string;
  initialDescription: string;
  // The event's time range, already formatted for display.
  timeLabel: string;
  // Tags attached to the event. The parent updates them after onAddTag / onRemoveTag worked.
  tags: Tag[];
  // Saves the changes. Resolves to an error message, or to null when saving worked.
  onSave: (event: EditedCalendarEvent) => Promise<string | null>;
  // Attach / detach one tag in the backend. Resolve to an error message, or to null when it worked.
  onAddTag: (tagId: number) => Promise<string | null>;
  onRemoveTag: (tagId: number) => Promise<string | null>;
  // Deletes the event in the backend. Resolves to an error message, or to null when it worked (then the parent closes the modal).
  onDelete: () => Promise<string | null>;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription);
  const [error, setError] = useState<string | null>(null);
  // True while saving, so the form cannot be submitted twice.
  const [saving, setSaving] = useState(false);
  // All tags of the user, offered below the event's tags so they can be added.
  const [userTags, setUserTags] = useState<Tag[]>([]);
  const [userTagsLoading, setUserTagsLoading] = useState(true);
  const [userTagsError, setUserTagsError] = useState<string | null>(null);
  // True while a tag is being added or removed, so only one tag request runs at a time.
  const [tagSaving, setTagSaving] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);
  // True after Delete was clicked: the modal asks "Delete this event?" instead of showing the form.
  // The form's state is kept, so Cancel goes back to the form with the text the user typed.
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // True while the delete request is running, so it is not sent twice.
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Loads the user's tags once when the modal opens, so tags created in the meantime are included.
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
        setUserTags(result.tags);
      } else {
        setUserTagsError(result.message);
      }
      setUserTagsLoading(false);
    }

    loadTags();
    return function () {
      cancelled = true;
    };
  }, []);

  async function handleAddTag(tagId: number) {
    if (tagSaving) {
      return;
    }
    setTagSaving(true);
    setTagError(null);
    const errorMessage = await onAddTag(tagId);
    setTagError(errorMessage);
    setTagSaving(false);
  }

  async function handleRemoveTag(tagId: number) {
    if (tagSaving) {
      return;
    }
    setTagSaving(true);
    setTagError(null);
    const errorMessage = await onRemoveTag(tagId);
    setTagError(errorMessage);
    setTagSaving(false);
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
    const errorMessage = await onSave({ title: trimmedTitle, description: description.trim() });
    // On success the parent closes the modal, so the state only has to be updated after an error.
    if (errorMessage !== null) {
      setError(errorMessage);
      setSaving(false);
    }
  }

  function handleCancelDelete() {
    setDeleteError(null);
    setConfirmingDelete(false);
  }

  async function handleDelete() {
    if (deleting) {
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    const errorMessage = await onDelete();
    // On success the parent closes the modal, so the state only has to be updated after an error.
    if (errorMessage !== null) {
      setDeleteError(errorMessage);
      setDeleting(false);
    }
  }

  // The confirmation is shown inside the same modal instead of the form. Both returns start
  // with <Modal>, so React keeps the same open dialog and only swaps what is inside it.
  if (confirmingDelete) {
    let deleteLabel: string;
    if (deleting) {
      deleteLabel = "Deleting...";
    } else {
      deleteLabel = "Delete event";
    }

    let deleteErrorBox = null;
    if (deleteError !== null) {
      deleteErrorBox = (
        <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
          {deleteError}
        </p>
      );
    }

    return (
      <Modal titleId="edit-calendar-event-title" onClose={onClose}>
        <div className="flex flex-col gap-3">
          <div>
            <h2 id="edit-calendar-event-title" className="text-lg font-semibold text-stone-800">
              Delete event
            </h2>
            <p className="text-sm text-stone-600">{timeLabel}</p>
          </div>

          {deleteErrorBox}

          <p className="wrap-break-word text-sm text-stone-600">
            Delete <span className="font-medium text-stone-800">{initialTitle}</span>? This cannot be undone.
          </p>

          <div className="flex justify-end gap-2">
            {/* autoFocus moves the keyboard focus here, because the Delete button that had it is gone now. */}
            <button
              type="button"
              onClick={handleCancelDelete}
              disabled={deleting}
              autoFocus
              className="rounded-md border border-peach bg-sand px-2.5 py-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-md bg-accent px-2.5 py-1 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {deleteLabel}
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  let errorBox = null;
  if (error !== null) {
    errorBox = (
      <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
        {error}
      </p>
    );
  }

  // The event's tags. The "x" is shown when the mouse is over the tag (or it has keyboard focus);
  // on touch screens there is no hover, so there it is always shown.
  let tagsContent;
  if (tags.length === 0) {
    tagsContent = <p className="text-sm text-stone-500">No tags.</p>;
  } else {
    tagsContent = (
      <ul className="flex flex-wrap gap-1.5">
        {tags.map(function (tag) {
          return (
            <li
              key={tag.id}
              className="group flex items-center gap-0.5 rounded-md border border-peach bg-sand py-0.5 pl-2 pr-0.5 text-sm text-stone-800"
            >
              {tag.name}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag.id)}
                disabled={tagSaving}
                aria-label={`Remove tag ${tag.name}`}
                title="Remove tag"
                className="rounded px-1 leading-none text-stone-500 opacity-0 transition duration-150 hover:bg-peach hover:text-red-700 focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100 disabled:cursor-not-allowed"
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  // The user's tags that are not attached to the event yet. Clicking one attaches it.
  const tagsToAdd: Tag[] = [];
  for (const userTag of userTags) {
    let attached = false;
    for (const tag of tags) {
      if (tag.id === userTag.id) {
        attached = true;
      }
    }
    if (!attached) {
      tagsToAdd.push(userTag);
    }
  }

  let addTagsContent;
  if (userTagsLoading) {
    addTagsContent = <p className="text-sm text-stone-500">Loading tags...</p>;
  } else if (userTagsError !== null) {
    addTagsContent = <p className="text-sm text-red-700">{userTagsError}</p>;
  } else if (userTags.length === 0) {
    addTagsContent = <p className="text-sm text-stone-500">You have no tags yet.</p>;
  } else if (tagsToAdd.length === 0) {
    addTagsContent = <p className="text-sm text-stone-500">All your tags are already added.</p>;
  } else {
    addTagsContent = (
      <div className="flex max-h-32 flex-wrap gap-1.5 overflow-y-auto">
        {tagsToAdd.map(function (tag) {
          return (
            <button
              key={tag.id}
              type="button"
              onClick={() => handleAddTag(tag.id)}
              disabled={tagSaving}
              aria-label={`Add tag ${tag.name}`}
              className="rounded-md border border-dashed border-peach bg-cream px-2 py-0.5 text-sm text-stone-600 transition-colors duration-200 hover:bg-peach hover:text-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              + {tag.name}
            </button>
          );
        })}
      </div>
    );
  }

  let tagErrorBox = null;
  if (tagError !== null) {
    tagErrorBox = <p role="alert" className="text-sm text-red-700">{tagError}</p>;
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
          <p className="text-sm text-stone-600">
            Tags <span className="text-stone-500">(changes are saved right away)</span>
          </p>
          {tagsContent}
          {tagErrorBox}
        </div>

        <div className="flex flex-col gap-1">
          <p className="text-sm text-stone-600">Add a tag</p>
          {addTagsContent}
        </div>

        {/* Delete sits on the left, away from Save, so it is not clicked by mistake. */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setConfirmingDelete(true)}
            disabled={saving}
            className="rounded-md border border-peach bg-sand px-2.5 py-1 text-sm text-red-700 transition-colors duration-200 hover:border-red-700/40 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Delete
          </button>
          <div className="flex gap-2">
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
        </div>
      </form>
    </Modal>
  );
}
