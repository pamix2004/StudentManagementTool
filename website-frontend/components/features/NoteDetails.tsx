"use client";

// A client component: it keeps the editing state and reacts to clicks and key presses.
import { ChangeEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import type { Note, Tag } from "@/lib/types";
import type { GetTagsResult } from "@/lib/api/tags";
import type { DeleteNoteResult } from "@/lib/api/notes";
import Modal from "@/components/ui/Modal";
import TrashIcon from "@/components/ui/TrashIcon";
import {
  addTagToNoteAction,
  deleteNoteAction,
  getTagsAction,
  removeTagFromNoteAction,
  updateNoteBodyAction,
  updateNoteTitleAction,
} from "@/app/notes/actions";

export type NoteTextChanges = { title?: string; body?: string };

type NoteField = "title" | "body";

// The whole note in a dialog: full title and text, which the grid shortens.
// Clicking the title or the text edits it in place, like a card on the Kanban board.
// Tags are added and removed here too, and the note can be deleted.
export default function NoteDetails({
  note,
  onTextChange,
  onAddTag,
  onRemoveTag,
  onDeleted,
  onClose,
}: {
  note: Note;
  // Changes the note on the page. The dialog saves the change in the backend itself.
  onTextChange: (noteId: number, changes: NoteTextChanges) => void;
  // Change one tag of the note on the page. The dialog saves the change in the backend itself.
  onAddTag: (noteId: number, tag: Tag) => void;
  onRemoveTag: (noteId: number, tagId: number) => void;
  // Called after the backend deleted the note. The parent removes it from the grid and closes the dialog.
  onDeleted: (noteId: number) => void;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState<NoteField | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Escape blurs the field too, so this tells handleBlur not to save.
  const cancelledRef = useRef(false);
  // All tags of the user, offered below the note's tags so they can be added.
  const [userTags, setUserTags] = useState<Tag[]>([]);
  const [userTagsLoading, setUserTagsLoading] = useState(true);
  const [userTagsError, setUserTagsError] = useState<string | null>(null);
  // True after the trash button was clicked: the dialog asks "Delete this note?" instead of showing the note.
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  // True while the delete request is running, so it is not sent twice.
  const [deleting, setDeleting] = useState(false);

  // Loads the user's tags once when the dialog opens, so tags created in the meantime are included.
  // The empty dependency list means it does not run again while the dialog stays open.
  useEffect(function () {
    // Set when the dialog closes before the response arrives (or when React runs the effect
    // twice in development), so the result of that request is ignored.
    let cancelled = false;

    async function loadTags(): Promise<void> {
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

  const titleId = `note-${note.id}-title`;

  function startEditing(field: NoteField): void {
    setEditing(field);
    if (field === "title") {
      setDraft(note.title);
    } else {
      setDraft(note.body);
    }
    setError(null);
  }

  // Lets keyboard users start editing too, the title and text can be focused with Tab.
  function handleTextKeyDown(event: KeyboardEvent<HTMLElement>, field: NoteField): void {
    if (event.key === "Enter") {
      event.preventDefault();
      startEditing(field);
    }
  }

  function handleFieldKeyDown(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>): void {
    if (event.key === "Escape") {
      // Without preventDefault the dialog would treat Escape as "close" as well.
      event.preventDefault();
      cancelledRef.current = true;
      event.currentTarget.blur();
      return;
    }

    if (event.key !== "Enter") {
      return;
    }
    // Enter saves the title. In the text Enter adds a new line, so Ctrl/Cmd+Enter saves instead.
    let shouldSave = false;
    if (editing === "title") {
      shouldSave = true;
    } else if (event.ctrlKey || event.metaKey) {
      shouldSave = true;
    }
    if (shouldSave) {
      event.preventDefault();
      event.currentTarget.blur();
    }
  }

  function handleDraftChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void {
    setDraft(event.target.value);
  }

  // Saving happens on blur, so clicking outside the field also saves it.
  async function handleBlur(): Promise<void> {
    const field = editing;
    if (field === null) {
      return;
    }

    if (cancelledRef.current) {
      cancelledRef.current = false;
      setEditing(null);
      return;
    }

    const newValue = draft.trim();
    setEditing(null);

    if (field === "title") {
      const oldTitle = note.title;
      if (newValue === oldTitle) {
        return;
      }
      if (newValue === "") {
        setError("The note needs a title.");
        return;
      }

      // Show the new text right away and save it in the background.
      onTextChange(note.id, { title: newValue });
      const result = await updateNoteTitleAction(note.id, newValue);
      if (!result.ok) {
        setError(`${result.message} The previous title was restored.`);
        onTextChange(note.id, { title: oldTitle });
      }
      return;
    }

    const oldBody = note.body;
    if (newValue === oldBody) {
      return;
    }
    if (newValue === "") {
      setError("The note cannot be empty.");
      return;
    }

    onTextChange(note.id, { body: newValue });
    const result = await updateNoteBodyAction(note.id, newValue);
    if (!result.ok) {
      setError(`${result.message} The previous text was restored.`);
      onTextChange(note.id, { body: oldBody });
    }
  }

  // Like the title, the tag is shown right away and saved in the background.
  // If saving fails, only this one tag is put back the way it was.
  async function handleAddTag(tag: Tag): Promise<void> {
    setError(null);
    onAddTag(note.id, tag);

    const result = await addTagToNoteAction(note.id, tag.id);
    if (!result.ok) {
      setError(result.message);
      onRemoveTag(note.id, tag.id);
    }
  }

  async function handleRemoveTag(tag: Tag): Promise<void> {
    setError(null);
    onRemoveTag(note.id, tag.id);

    const result = await removeTagFromNoteAction(note.id, tag.id);
    if (!result.ok) {
      setError(result.message);
      onAddTag(note.id, tag);
    }
  }

  function handleStartDelete(): void {
    setError(null);
    setConfirmingDelete(true);
  }

  function handleCancelDelete(): void {
    setError(null);
    setConfirmingDelete(false);
  }

  // Unlike the title or the tags, the note is removed from the grid only after the backend deleted it,
  // because a deleted note cannot be put back if the request fails.
  async function handleDelete(): Promise<void> {
    if (deleting) {
      return;
    }

    setDeleting(true);
    setError(null);
    let result: DeleteNoteResult;
    try {
      result = await deleteNoteAction(note.id);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not delete the note. Please try again." };
    }

    if (!result.ok) {
      setError(result.message);
      setDeleting(false);
      return;
    }
    // The parent removes the note and closes this dialog, so "deleting" stays true until then.
    onDeleted(note.id);
  }

  // The confirmation is shown inside the same dialog instead of the note. Both returns start
  // with <Modal>, so React keeps the same open dialog and only swaps what is inside it.
  if (confirmingDelete) {
    let deleteLabel: string;
    if (deleting) {
      deleteLabel = "Deleting...";
    } else {
      deleteLabel = "Delete note";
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
            Delete note
          </h2>

          {deleteErrorMessage}

          <p className="wrap-break-word text-sm text-stone-600">
            Delete <span className="font-medium text-stone-800">{note.title}</span>? This cannot be undone.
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

  const tags = note.tags;

  // The note's tags. The "x" is shown when the mouse is over the tag (or it has keyboard focus);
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

  // The user's tags that are not attached to the note yet. Clicking one attaches it.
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

  const fieldClass = "w-full rounded border border-accent bg-cream px-2 py-1 text-stone-800 focus:outline-none";

  let errorContent = null;
  if (error !== null) {
    errorContent = (
      <p role="alert" className="mb-3 rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
        {error}
      </p>
    );
  }

  let titleContent;
  if (editing === "title") {
    titleContent = (
      <input
        type="text"
        value={draft}
        onChange={handleDraftChange}
        onKeyDown={handleFieldKeyDown}
        onBlur={handleBlur}
        maxLength={255}
        autoFocus
        aria-label="Note title"
        className={`${fieldClass} text-lg font-semibold`}
      />
    );
  } else {
    titleContent = (
      <h2
        id={titleId}
        role="button"
        tabIndex={0}
        onClick={() => startEditing("title")}
        onKeyDown={(event) => handleTextKeyDown(event, "title")}
        title="Click to edit"
        className="-mx-1 min-w-0 cursor-text wrap-break-word rounded px-1 text-lg font-semibold text-stone-800 transition-colors duration-200 hover:bg-sand focus-visible:outline-2 focus-visible:outline-accent"
      >
        {note.title}
      </h2>
    );
  }

  let bodyContent;
  if (editing === "body") {
    bodyContent = (
      <>
        <textarea
          value={draft}
          onChange={handleDraftChange}
          onKeyDown={handleFieldKeyDown}
          onBlur={handleBlur}
          autoFocus
          rows={10}
          placeholder="Take a note..."
          aria-label="Note text"
          className={`${fieldClass} resize-y text-sm placeholder:text-stone-500`}
        />
        <p className="mt-1 text-xs text-stone-500">Ctrl+Enter or click outside to save, Escape to cancel.</p>
      </>
    );
  } else {
    bodyContent = (
      <div
        role="button"
        tabIndex={0}
        onClick={() => startEditing("body")}
        onKeyDown={(event) => handleTextKeyDown(event, "body")}
        title="Click to edit"
        className="cursor-text rounded-md border border-peach bg-sand px-3 py-2 text-sm transition-colors duration-200 hover:border-accent/50 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <p className="whitespace-pre-line wrap-break-word text-stone-800">{note.body}</p>
      </div>
    );
  }

  return (
    <Modal titleId={titleId} onClose={onClose}>
      {errorContent}

      <div className="flex items-start justify-between gap-3">
        {titleContent}
        {/* Delete and Close sit together on the right, with the same height, like in the Kanban card dialog. */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={handleStartDelete}
            aria-label="Delete note"
            title="Delete note"
            className="rounded-md border border-peach bg-sand p-1.5 text-stone-600 transition-colors duration-200 hover:border-red-700/40 hover:bg-red-500/10 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-accent"
          >
            <TrashIcon className="h-4 w-4" />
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

      <div className="mt-4">{bodyContent}</div>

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
