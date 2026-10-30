"use client";

import { KeyboardEvent, useRef, useState } from "react";
import type { KanbanCard } from "@/lib/types";
import Modal from "@/components/ui/Modal";
import { PRIORITY_BADGE, formatDeadline } from "@/components/features/KanbanCardView";
import { updateKanbanCardDescriptionAction, updateKanbanCardTitleAction } from "@/app/kanban-module/[kanbanId]/actions";

export type KanbanCardTextChanges = { title?: string; description?: string | null };

// The whole card in a dialog: full title and description, which the board shortens.
// Clicking the title or the description edits it in place, like a note on the notes page.
export default function KanbanCardDetails({
  card,
  columnTitle,
  onTextChange,
  onClose,
}: {
  card: KanbanCard;
  columnTitle: string | null;
  onTextChange: (cardId: number, changes: KanbanCardTextChanges) => void;
  onClose: () => void;
}) {
  const [editing, setEditing] = useState<"title" | "description" | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  // Escape blurs the field too, so this tells handleBlur not to save.
  const cancelledRef = useRef(false);

  const badge = card.priority ? PRIORITY_BADGE[card.priority] : null;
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

  const fieldClass =
    "w-full rounded border border-accent bg-cream px-2 py-1 text-stone-800 focus:outline-none";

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
        <button
          type="button"
          onClick={onClose}
          className="shrink-0 rounded-md border border-peach bg-sand px-2.5 py-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach"
        >
          Close
        </button>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-stone-600">
        {columnTitle && <span>In {columnTitle}</span>}
        {badge && <span className={`rounded border px-1.5 py-0.5 ${badge.className}`}>{badge.label} priority</span>}
        {card.deadline && <span>Due {formatDeadline(card.deadline)}</span>}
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
    </Modal>
  );
}
