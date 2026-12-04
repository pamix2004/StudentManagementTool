"use client";

import { KeyboardEvent, useEffect, useRef, useState } from "react";
import type { KanbanCard, KanbanCardPriority, Tag } from "@/lib/types";
import type { GetTagsResult } from "@/lib/api/tags";
import type { ArchiveKanbanCardResult, DeleteKanbanCardResult, UpdateKanbanCardResult } from "@/lib/api/kanbanCards";
import Modal from "@/components/ui/Modal";
import { PRIORITY_BADGE, formatDeadline, isDeadlinePassed } from "@/components/features/KanbanCardView";
import {
  addTagToKanbanCardAction,
  archiveKanbanCardAction,
  deleteKanbanCardAction,
  getTagsAction,
  removeTagFromKanbanCardAction,
  updateKanbanCardDeadlineAction,
  updateKanbanCardDescriptionAction,
  updateKanbanCardPriorityAction,
  updateKanbanCardTitleAction,
} from "@/app/kanban-module/[kanbanId]/actions";

export type KanbanCardTextChanges = { title?: string; description?: string | null };

// The choices shown in the "Priority" row, null means "no priority".
const PRIORITY_CHOICES: (KanbanCardPriority | null)[] = [null, "low", "medium", "high"];

// The datetime-local input works with "2026-11-05T18:00", the backend sends "2026-11-05T18:00:00".
// An empty string means "no deadline" in the input.
function deadlineToInputValue(deadline: string | null): string {
  if (deadline === null) {
    return "";
  }
  return deadline.slice(0, 16);
}

// The whole card in a dialog: full title and description, which the board shortens.
// Clicking the title or the description edits it in place, like a note on the notes page.
// The deadline, the priority and the tags are changed here too, and the card can be archived or deleted.
export default function KanbanCardDetails({
  card,
  columnTitle,
  onTextChange,
  onDeadlineChange,
  onPriorityChange,
  onAddTag,
  onRemoveTag,
  onDeleted,
  onArchived,
  onClose,
}: {
  card: KanbanCard;
  columnTitle: string | null;
  onTextChange: (cardId: number, changes: KanbanCardTextChanges) => void;
  // Changes the deadline of the card on the page (null removes it). The dialog saves the change in the backend itself.
  onDeadlineChange: (cardId: number, deadline: string | null) => void;
  // Changes the priority of the card on the page. The dialog saves the change in the backend itself.
  onPriorityChange: (cardId: number, priority: KanbanCardPriority | null) => void;
  // Change one tag of the card on the page. The dialog saves the change in the backend itself.
  onAddTag: (cardId: number, tag: Tag) => void;
  onRemoveTag: (cardId: number, tagId: number) => void;
  // Called after the backend deleted the card. The parent removes it from the board and closes the dialog.
  onDeleted: (cardId: number) => void;
  // Called after the backend archived the card. The parent removes it from the board and closes the dialog.
  onArchived: (cardId: number) => void;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState<"title" | "description" | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Escape blurs the field too, so this tells handleBlur not to save.
  const cancelledRef = useRef(false);
  // All tags of the user, offered below the card's tags so they can be added.
  const [userTags, setUserTags] = useState<Tag[]>([]);
  const [userTagsLoading, setUserTagsLoading] = useState(true);
  const [userTagsError, setUserTagsError] = useState<string | null>(null);
  // True while a new priority is being saved. The buttons are disabled then, so a failed request
  // can always restore the priority the card had before.
  const [savingPriority, setSavingPriority] = useState(false);
  // The value in the deadline field. It is saved only with the "Save" button, because the field
  // reports a change after every typed part of the date and each of them would be a request otherwise.
  const [deadlineDraft, setDeadlineDraft] = useState(deadlineToInputValue(card.deadline));
  // True while a new deadline is being saved, like savingPriority.
  const [savingDeadline, setSavingDeadline] = useState(false);
  // True after the trash button was clicked: the dialog asks "Delete this card?" instead of showing the details.
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // True while the delete request is running, so it is not sent twice.
  const [deleting, setDeleting] = useState(false);
  // True while the archive request is running, so it is not sent twice.
  const [archiving, setArchiving] = useState(false);

  // Loads the user's tags once when the dialog opens, so tags created in the meantime are included.
  // The empty dependency list means it does not run again while the dialog stays open.
  useEffect(function () {
    // Set when the dialog closes before the response arrives (or when React runs the effect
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

  const titleId = `kanban-card-${card.id}-title`;

  function startEditing(field: "title" | "description") {
    setEditing(field);
    setDraft(card[field] ?? "");
    setError(null);
  }

  // Lets keyboard users start editing too, the title and description can be focused with Tab.
  function handleTextKeyDown(event: KeyboardEvent<HTMLElement>, field: "title" | "description") {
    if (event.key === "Enter") {
      event.preventDefault();
      startEditing(field);
    }
  }

  function handleFieldKeyDown(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
    if (event.key === "Escape") {
      // Without preventDefault the dialog would treat Escape as "close" as well.
      event.preventDefault();
      cancelledRef.current = true;
      event.currentTarget.blur();
    }
    // Enter saves the title. In the description Enter adds a new line, so Ctrl/Cmd+Enter saves instead.
    if (event.key === "Enter" && (editing === "title" || event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  // Saving happens on blur, so clicking outside the field also saves it.
  async function handleBlur() {
    const field = editing;
    if (!field) return;

    if (cancelledRef.current) {
      cancelledRef.current = false;
      setEditing(null);
      return;
    }

    const newValue = draft.trim();
    setEditing(null);

    if (field === "title") {
      const oldTitle = card.title;
      if (newValue === oldTitle) return;
      if (!newValue) {
        setError("The card needs a title.");
        return;
      }

      // Show the new text right away and save it in the background.
      onTextChange(card.id, { title: newValue });
      const result = await updateKanbanCardTitleAction(card.id, newValue);
      if (!result.ok) {
        setError(`${result.message} The previous title was restored.`);
        onTextChange(card.id, { title: oldTitle });
      }
      return;
    }

    // An emptied description is allowed, it removes the description.
    const oldDescription = card.description;
    const newDescription = newValue || null;
    if (newDescription === oldDescription) return;

    onTextChange(card.id, { description: newDescription });
    const result = await updateKanbanCardDescriptionAction(card.id, newValue);
    if (!result.ok) {
      setError(`${result.message} The previous description was restored.`);
      onTextChange(card.id, { description: oldDescription });
    }
  }

  // Like the title, the new priority is shown right away and saved in the background.
  async function handlePriorityClick(priority: KanbanCardPriority | null) {
    if (savingPriority || priority === card.priority) {
      return;
    }

    const oldPriority = card.priority;
    setError(null);
    setSavingPriority(true);
    onPriorityChange(card.id, priority);

    let result: UpdateKanbanCardResult;
    try {
      result = await updateKanbanCardPriorityAction(card.id, priority);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not save the priority. Please try again." };
    }
    if (!result.ok) {
      setError(`${result.message} The previous priority was restored.`);
      onPriorityChange(card.id, oldPriority);
    }
    setSavingPriority(false);
  }

  // Like the priority, the new deadline is shown right away and saved in the background.
  // newDeadline is e.g. "2026-11-05T18:00:00", null removes the deadline.
  async function saveDeadline(newDeadline: string | null) {
    if (savingDeadline || newDeadline === card.deadline) {
      return;
    }

    const oldDeadline = card.deadline;
    setError(null);
    setSavingDeadline(true);
    onDeadlineChange(card.id, newDeadline);

    let result: UpdateKanbanCardResult;
    try {
      result = await updateKanbanCardDeadlineAction(card.id, newDeadline);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not save the deadline. Please try again." };
    }
    if (!result.ok) {
      setError(`${result.message} The previous deadline was restored.`);
      onDeadlineChange(card.id, oldDeadline);
      setDeadlineDraft(deadlineToInputValue(oldDeadline));
    }
    setSavingDeadline(false);
  }

  function handleSaveDeadline() {
    // The field is empty while the date is not fully entered, "Remove" is used to remove the deadline.
    if (deadlineDraft === "") {
      return;
    }
    // The backend LocalDateTime also expects seconds.
    saveDeadline(`${deadlineDraft}:00`);
  }

  function handleRemoveDeadline() {
    setDeadlineDraft("");
    saveDeadline(null);
  }

  // Like the title, the tag is shown right away and saved in the background.
  // If saving fails, only this one tag is put back the way it was.
  async function handleAddTag(tag: Tag) {
    setError(null);
    onAddTag(card.id, tag);

    const result = await addTagToKanbanCardAction(card.id, tag.id);
    if (!result.ok) {
      setError(result.message);
      onRemoveTag(card.id, tag.id);
    }
  }

  async function handleRemoveTag(tag: Tag) {
    setError(null);
    onRemoveTag(card.id, tag.id);

    const result = await removeTagFromKanbanCardAction(card.id, tag.id);
    if (!result.ok) {
      setError(result.message);
      onAddTag(card.id, tag);
    }
  }

  function handleStartDelete() {
    setError(null);
    setConfirmingDelete(true);
  }

  function handleCancelDelete() {
    setError(null);
    setConfirmingDelete(false);
  }

  // Unlike the title or the tags, the card is removed from the board only after the backend deleted it,
  // because a deleted card cannot be put back if the request fails.
  async function handleDelete(): Promise<void> {
    if (deleting) {
      return;
    }

    setDeleting(true);
    setError(null);
    let result: DeleteKanbanCardResult;
    try {
      result = await deleteKanbanCardAction(card.id);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not delete the card. Please try again." };
    }

    if (!result.ok) {
      setError(result.message);
      setDeleting(false);
      return;
    }
    // The parent removes the card and closes this dialog, so "deleting" stays true until then.
    onDeleted(card.id);
  }

  // Archiving can be undone from the archive of the board, so it is not confirmed. Like deleting, the card
  // is removed from the board only after the backend archived it.
  async function handleArchive(): Promise<void> {
    if (archiving || deleting) {
      return;
    }

    setArchiving(true);
    setError(null);
    let result: ArchiveKanbanCardResult;
    try {
      result = await archiveKanbanCardAction(card.id);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not archive the card. Please try again." };
    }

    if (!result.ok) {
      setError(result.message);
      setArchiving(false);
      return;
    }
    // The parent removes the card and closes this dialog, so "archiving" stays true until then.
    onArchived(card.id);
  }

  // The confirmation is shown inside the same dialog instead of the details. Both returns start
  // with <Modal>, so React keeps the same open dialog and only swaps what is inside it.
  if (confirmingDelete) {
    let deleteLabel: string;
    if (deleting) {
      deleteLabel = "Deleting...";
    } else {
      deleteLabel = "Delete card";
    }

    let deleteErrorMessage = null;
    if (error !== null) {
      deleteErrorMessage = (
        <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
          {error}
        </p>
      );
    }

    return (
      <Modal titleId={titleId} onClose={onClose}>
        <div className="flex flex-col gap-3">
          <h2 id={titleId} className="text-lg font-semibold text-stone-800">
            Delete card
          </h2>

          {deleteErrorMessage}

          <p className="wrap-break-word text-sm text-stone-600">
            Delete <span className="font-medium text-stone-800">{card.title}</span>? This cannot be undone.
          </p>

          <div className="flex justify-end gap-2">
            {/* autoFocus moves the keyboard focus here, because the trash button that had it is gone now. */}
            <button
              type="button"
              onClick={handleCancelDelete}
              disabled={deleting}
              autoFocus
              className="rounded-md border border-peach bg-cream px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {deleteLabel}
            </button>
          </div>
        </div>
      </Modal>
    );
  }

  const tags = card.tags;

  // The card's tags. The "x" is shown when the mouse is over the tag (or it has keyboard focus);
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
                onClick={() => handleRemoveTag(tag)}
                aria-label={`Remove tag ${tag.name}`}
                title="Remove tag"
                className="rounded px-1 leading-none text-stone-500 opacity-0 transition duration-150 hover:bg-peach hover:text-red-700 focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  // The user's tags that are not attached to the card yet. Clicking one attaches it.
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
              onClick={() => handleAddTag(tag)}
              aria-label={`Add tag ${tag.name}`}
              className="rounded-md border border-dashed border-peach bg-cream px-2 py-0.5 text-sm text-stone-600 transition-colors duration-200 hover:bg-peach hover:text-stone-800"
            >
              + {tag.name}
            </button>
          );
        })}
      </div>
    );
  }

  // One button per priority. The selected one uses the same colours as the badge on the board.
  const priorityButtons = PRIORITY_CHOICES.map(function (choice) {
    let label: string;
    let selectedClass: string;
    if (choice === null) {
      label = "None";
      selectedClass = "border-stone-400 bg-sand text-stone-800";
    } else {
      label = PRIORITY_BADGE[choice].label;
      selectedClass = PRIORITY_BADGE[choice].className;
    }

    const isSelected = choice === card.priority;
    let stateClass: string;
    if (isSelected) {
      stateClass = `${selectedClass} font-medium`;
    } else {
      stateClass = "border-peach bg-cream text-stone-600 hover:bg-peach hover:text-stone-800";
    }

    let key: string;
    if (choice === null) {
      key = "none";
    } else {
      key = choice;
    }

    return (
      <button
        key={key}
        type="button"
        onClick={() => handlePriorityClick(choice)}
        disabled={savingPriority}
        // Tells screen readers which button is the current priority.
        aria-pressed={isSelected}
        className={`rounded-md border px-2.5 py-0.5 text-sm transition-colors duration-200 disabled:cursor-wait disabled:opacity-60 ${stateClass}`}
      >
        {label}
      </button>
    );
  });

  const fieldClass =
    "w-full rounded border border-accent bg-cream px-2 py-1 text-stone-800 focus:outline-none";

  // The text next to the column name. An overdue deadline is shown in red, like the card on the board.
  // The dialog is only opened by a click, so it never renders on the server and can read the time directly.
  let deadlineInfo = null;
  if (card.deadline !== null) {
    if (isDeadlinePassed(card.deadline, new Date())) {
      deadlineInfo = <span className="font-medium text-red-700">Overdue: {formatDeadline(card.deadline)}</span>;
    } else {
      deadlineInfo = <span>Due {formatDeadline(card.deadline)}</span>;
    }
  }

  // "Save" is only active when a full date was entered and it differs from the saved deadline.
  const deadlineChanged = deadlineDraft !== "" && deadlineDraft !== deadlineToInputValue(card.deadline);

  let removeDeadlineButton = null;
  if (card.deadline !== null) {
    removeDeadlineButton = (
      <button
        type="button"
        onClick={handleRemoveDeadline}
        disabled={savingDeadline}
        className="rounded-md border border-peach bg-cream px-2.5 py-1 text-sm text-stone-600 transition-colors duration-200 hover:bg-peach hover:text-stone-800 disabled:cursor-wait disabled:opacity-60"
      >
        Remove
      </button>
    );
  }

  let archiveLabel: string;
  if (archiving) {
    archiveLabel = "Archiving...";
  } else {
    archiveLabel = "Archive";
  }

  return (
    <Modal titleId={titleId} onClose={onClose}>
      {error && (
        <p role="alert" className="mb-3 rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="flex items-start justify-between gap-3">
        {editing === "title" ? (
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleFieldKeyDown}
            onBlur={handleBlur}
            maxLength={255}
            autoFocus
            aria-label="Card title"
            className={`${fieldClass} text-lg font-semibold`}
          />
        ) : (
          <h2
            id={titleId}
            role="button"
            tabIndex={0}
            onClick={() => startEditing("title")}
            onKeyDown={(e) => handleTextKeyDown(e, "title")}
            title="Click to edit"
            className="-mx-1 min-w-0 cursor-text wrap-break-word rounded px-1 text-lg font-semibold text-stone-800 transition-colors duration-200 hover:bg-sand focus-visible:outline-2 focus-visible:outline-accent"
          >
            {card.title}
          </h2>
        )}
        {/* Archive, Delete and Close sit together on the right, with the same height. */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleArchive}
            disabled={archiving}
            title="Move the card to the archive of the board"
            className="rounded-md border border-peach bg-sand px-2.5 py-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-wait disabled:opacity-60"
          >
            {archiveLabel}
          </button>
          <button
            type="button"
            aria-label="Delete card"
            title="Delete card"
            className="rounded-md border border-peach bg-sand p-1.5 text-stone-600 transition-colors duration-200 hover:border-red-700/40 hover:bg-red-500/10 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-accent"
            onClick={handleStartDelete}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="h-4 w-4"
            >
              <path d="M3 6h18" />            {/* pokrywa kosza */}
              <path d="M8 6V4h8v2" />         {/* uchwyt */}
              <path d="M19 6l-1 14H6L5 6" />  {/* korpus */}
              <path d="M10 11v6" />           {/* lewa pionowa kreska */}
              <path d="M14 11v6" />           {/* prawa pionowa kreska */}
            </svg>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-peach bg-sand px-2.5 py-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach"
          >
            Close
          </button>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-stone-600">
        {columnTitle && <span>In {columnTitle}</span>}
        {deadlineInfo}
      </div>

      <div className="mt-4">
        {editing === "description" ? (
          <>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleFieldKeyDown}
              onBlur={handleBlur}
              autoFocus
              rows={6}
              placeholder="Add a description..."
              aria-label="Card description"
              className={`${fieldClass} resize-y text-sm placeholder:text-stone-500`}
            />
            <p className="mt-1 text-xs text-stone-500">Ctrl+Enter or click outside to save, Escape to cancel.</p>
          </>
        ) : (
          <div
            role="button"
            tabIndex={0}
            onClick={() => startEditing("description")}
            onKeyDown={(e) => handleTextKeyDown(e, "description")}
            title="Click to edit"
            className="cursor-text rounded-md border border-peach bg-sand px-3 py-2 text-sm transition-colors duration-200 hover:border-accent/50 focus-visible:outline-2 focus-visible:outline-accent"
          >
            {card.description ? (
              <p className="whitespace-pre-line wrap-break-word text-stone-800">{card.description}</p>
            ) : (
              <p className="text-stone-500">No description. Click to add one.</p>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-col gap-1">
        <label htmlFor={`kanban-card-${card.id}-deadline`} className="text-sm text-stone-600">
          Deadline
        </label>
        <div className="flex flex-wrap items-center gap-1.5">
          <input
            id={`kanban-card-${card.id}-deadline`}
            type="datetime-local"
            value={deadlineDraft}
            onChange={(e) => setDeadlineDraft(e.target.value)}
            disabled={savingDeadline}
            className="rounded border border-peach bg-cream px-2 py-1 text-sm text-stone-800 transition-colors duration-200 focus:border-accent focus:outline-none disabled:opacity-60"
          />
          <button
            type="button"
            onClick={handleSaveDeadline}
            disabled={!deadlineChanged || savingDeadline}
            className="rounded-md bg-accent px-2.5 py-1 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save
          </button>
          {removeDeadlineButton}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-1">
        <p className="text-sm text-stone-600">Priority</p>
        <div role="group" aria-label="Priority" className="flex flex-wrap gap-1.5">
          {priorityButtons}
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-1">
        <p className="text-sm text-stone-600">Tags</p>
        {tagsContent}
      </div>

      <div className="mt-3 flex flex-col gap-1">
        <p className="text-sm text-stone-600">Add a tag</p>
        {addTagsContent}
      </div>
    </Modal>
  );
}
