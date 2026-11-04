"use client";

// Client component because every row can switch between showing the tag,
// an edit form and a delete confirmation.

import { KeyboardEvent, SubmitEvent, useState } from "react";
import { deleteTagAction, updateTagNameAction } from "@/app/tags/actions";
import CreateTag from "@/components/features/CreateTag";
import type { Tag } from "@/lib/types";

const secondaryButtonClass =
  "rounded-md border border-peach bg-cream px-2.5 py-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "rounded-md bg-accent px-2.5 py-1 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

export default function TagsList({ tags }: { tags: Tag[] }) {
  const [tagList, setTagList] = useState<Tag[]>(tags);

  function handleCreated(newTag: Tag): void {
    const updated: Tag[] = [];
    for (const tag of tagList) {
      updated.push(tag);
    }
    updated.push(newTag);
    setTagList(updated);
  }

  function handleRenamed(updatedTag: Tag): void {
    const updated: Tag[] = [];
    for (const tag of tagList) {
      if (tag.id === updatedTag.id) {
        updated.push(updatedTag);
      } else {
        updated.push(tag);
      }
    }
    setTagList(updated);
  }

  function handleDeleted(tagId: number): void {
    const updated: Tag[] = [];
    for (const tag of tagList) {
      if (tag.id !== tagId) {
        updated.push(tag);
      }
    }
    setTagList(updated);
  }

  let list;
  if (tagList.length === 0) {
    list = <p className="text-stone-500">No tags yet.</p>;
  } else {
    list = (
      <ul className="divide-y divide-peach rounded-md border border-peach bg-sand">
        {tagList.map(function (tag) {
          return <TagRow key={tag.id} tag={tag} onRenamed={handleRenamed} onDeleted={handleDeleted} />;
        })}
      </ul>
    );
  }

  return (
    <div>
      <CreateTag onCreated={handleCreated} />
      {list}
    </div>
  );
}

type RowMode = "view" | "editing" | "confirmDelete";

function TagRow({
  tag,
  onRenamed,
  onDeleted,
}: {
  tag: Tag;
  onRenamed: (updatedTag: Tag) => void;
  onDeleted: (tagId: number) => void;
}) {
  const [mode, setMode] = useState<RowMode>("view");
  const [draft, setDraft] = useState(tag.name);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function startEditing(): void {
    setDraft(tag.name);
    setError(null);
    setMode("editing");
  }

  function startDeleting(): void {
    setError(null);
    setMode("confirmDelete");
  }

  function cancel(): void {
    setError(null);
    setMode("view");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Escape") {
      cancel();
    }
  }

  async function handleSave(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const newName = draft.trim();
    if (newName === "") {
      return;
    }

    // Nothing changed, so there is no need to call the backend.
    if (newName === tag.name) {
      setMode("view");
      return;
    }

    setSaving(true);
    const result = await updateTagNameAction(tag.id, newName);
    setSaving(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    setError(null);
    setMode("view");
    onRenamed(result.tag);
  }

  async function handleDelete(): Promise<void> {
    setSaving(true);
    const result = await deleteTagAction(tag.id);
    setSaving(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    // The parent removes this row, so no state has to be reset here.
    onDeleted(tag.id);
  }

  let errorMessage = null;
  if (error !== null) {
    errorMessage = (
      <p role="alert" className="mt-2 rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
        {error}
      </p>
    );
  }

  let content;
  if (mode === "editing") {
    let saveLabel = "Save";
    if (saving) {
      saveLabel = "Saving...";
    }

    content = (
      <form onSubmit={handleSave} className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={255}
          autoFocus
          aria-label="Tag name"
          className="w-full min-w-0 rounded border border-peach bg-cream px-2 py-1 text-sm text-stone-800 placeholder:text-stone-500 transition-colors duration-200 focus:border-accent focus:outline-none sm:w-auto sm:flex-1"
        />
        <button type="submit" disabled={draft.trim() === "" || saving} className={primaryButtonClass}>
          {saveLabel}
        </button>
        <button type="button" onClick={cancel} disabled={saving} className={secondaryButtonClass}>
          Cancel
        </button>
      </form>
    );
  } else if (mode === "confirmDelete") {
    let deleteLabel = "Delete";
    if (saving) {
      deleteLabel = "Deleting...";
    }

    content = (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 text-sm text-stone-800">
          Delete <span className="font-medium">{tag.name}</span>? It will also be removed from your calendar events.
        </p>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={handleDelete} disabled={saving} className={primaryButtonClass}>
            {deleteLabel}
          </button>
          <button type="button" onClick={cancel} disabled={saving} className={secondaryButtonClass}>
            Cancel
          </button>
        </div>
      </div>
    );
  } else {
    content = (
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 break-words text-stone-800">{tag.name}</span>
        <div className="flex shrink-0 gap-2">
          <button type="button" onClick={startEditing} className={secondaryButtonClass}>
            Rename
          </button>
          <button type="button" onClick={startDeleting} className={secondaryButtonClass}>
            Delete
          </button>
        </div>
      </div>
    );
  }

  return (
    <li className="px-3 py-2">
      {content}
      {errorMessage}
    </li>
  );
}
