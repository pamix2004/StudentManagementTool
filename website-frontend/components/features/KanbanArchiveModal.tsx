"use client";

import { useEffect, useState } from "react";
import { generateKeyBetween } from "fractional-indexing";
import Modal from "@/components/ui/Modal";
import { PRIORITY_BADGE, formatDeadline } from "@/components/features/KanbanCardView";
import type { GetArchivedKanbanCardsResult, RestoreKanbanCardResult, DeleteKanbanCardResult } from "@/lib/api/kanbanCards";
import type { ArchivedKanbanCard, KanbanCard, KanbanColumn } from "@/lib/types";
import {
  deleteKanbanCardAction,
  getArchivedKanbanCardsAction,
  restoreKanbanCardAction,
} from "@/app/kanban-module/[kanbanId]/actions";

const secondaryButtonClass =
  "rounded-md border border-peach bg-cream px-2.5 py-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "rounded-md bg-accent px-2.5 py-1 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

// The archive of a board. Lists the archived cards and lets the user put each of them back into a column
// of the board, or delete it for good. The list is loaded every time the dialog opens, so cards archived
// on the phone in the meantime are shown too.
export default function KanbanArchiveModal({
  kanbanBoardId,
  columns,
  cards,
  onRestored,
  onClose,
}: {
  kanbanBoardId: number;
  // The columns of the board, sorted by position. A card can be restored into any of them.
  columns: KanbanColumn[];
  // The cards on the board, used to put a restored card after the last card of its new column.
  cards: KanbanCard[];
  // Called after the backend restored the card. The parent adds it to the board.
  onRestored: (card: KanbanCard) => void;
  onClose: () => void;
}) {
  // null while the archive is loading.
  const [archivedCards, setArchivedCards] = useState<ArchivedKanbanCard[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // The column chosen for each card (card id -> column id). A card without an entry uses the first column.
  const [chosenColumns, setChosenColumns] = useState<Record<number, number>>({});
  // The card that is being restored or deleted right now. Only one request runs at a time.
  const [busyCardId, setBusyCardId] = useState<number | null>(null);
  // The card whose "Delete" was clicked, it asks for confirmation in its own row.
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Loads the archive once when the dialog opens. The dialog is unmounted when it closes,
  // so the next opening loads it again.
  useEffect(
    function () {
      // Set when the dialog closes before the answer arrives (or when React runs the effect
      // twice in development), so that answer is ignored.
      let cancelled = false;

      async function loadArchive() {
        let result: GetArchivedKanbanCardsResult;
        try {
          result = await getArchivedKanbanCardsAction(kanbanBoardId);
        } catch {
          // The action itself failed, e.g. the Next.js server cannot be reached.
          result = { ok: false, message: "Could not load the archive. Please try again." };
        }
        if (cancelled) {
          return;
        }

        if (result.ok) {
          setArchivedCards(result.cards);
        } else {
          setLoadError(result.message);
        }
      }

      loadArchive();
      return function () {
        cancelled = true;
      };
    },
    [kanbanBoardId],
  );

  function chosenColumnId(cardId: number): number | null {
    const chosen = chosenColumns[cardId];
    if (chosen !== undefined) {
      return chosen;
    }
    if (columns.length === 0) {
      return null;
    }
    return columns[0].id;
  }

  function handleColumnChange(cardId: number, columnId: number) {
    const updated: Record<number, number> = { ...chosenColumns };
    updated[cardId] = columnId;
    setChosenColumns(updated);
  }

  // Removes one card from the list shown in the dialog.
  function removeFromList(cardId: number) {
    setArchivedCards(function (current: ArchivedKanbanCard[] | null): ArchivedKanbanCard[] | null {
      if (current === null) {
        return null;
      }
      const remaining: ArchivedKanbanCard[] = [];
      for (const card of current) {
        if (card.id !== cardId) {
          remaining.push(card);
        }
      }
      return remaining;
    });
  }

  async function handleRestore(cardId: number) {
    if (busyCardId !== null) {
      return;
    }
    const columnId = chosenColumnId(cardId);
    if (columnId === null) {
      return;
    }

    // The restored card goes to the bottom of the column, so its key is placed after the last card there.
    // The parent keeps the cards of a column in their order, so the last one found is the last in the column.
    let lastPosition: string | null = null;
    for (const card of cards) {
      if (card.kanbanColumnId === columnId) {
        lastPosition = card.position;
      }
    }
    const position = generateKeyBetween(lastPosition, null);

    setBusyCardId(cardId);
    setError(null);
    let result: RestoreKanbanCardResult;
    try {
      result = await restoreKanbanCardAction(cardId, columnId, position);
    } catch {
      result = { ok: false, message: "Could not restore the card. Please try again." };
    }
    setBusyCardId(null);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    removeFromList(cardId);
    onRestored(result.card);
  }

  async function handleDelete(cardId: number) {
    if (busyCardId !== null) {
      return;
    }

    setBusyCardId(cardId);
    setError(null);
    let result: DeleteKanbanCardResult;
    try {
      result = await deleteKanbanCardAction(cardId);
    } catch {
      result = { ok: false, message: "Could not delete the card. Please try again." };
    }
    setBusyCardId(null);
    setConfirmingDeleteId(null);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    removeFromList(cardId);
  }

  let errorMessage = null;
  if (error !== null) {
    errorMessage = (
      <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
        {error}
      </p>
    );
  }

  let content;
  if (loadError !== null) {
    content = <p className="text-sm text-red-700">{loadError}</p>;
  } else if (archivedCards === null) {
    content = <p className="text-sm text-stone-500">Loading...</p>;
  } else if (archivedCards.length === 0) {
    content = <p className="text-sm text-stone-500">No archived cards on this board.</p>;
  } else {
    content = (
      <ul className="flex flex-col gap-2">
        {archivedCards.map(function (card) {
          return (
            <li key={card.id} className="flex flex-col gap-2 rounded-md border border-peach bg-sand p-3">
              {renderCardInfo(card)}
              {renderCardActions(card)}
            </li>
          );
        })}
      </ul>
    );
  }

  function renderCardInfo(card: ArchivedKanbanCard) {
    let priorityBadge = null;
    if (card.priority !== null) {
      const badge = PRIORITY_BADGE[card.priority];
      priorityBadge = <span className={`rounded border px-1.5 text-xs ${badge.className}`}>{badge.label}</span>;
    }

    let archivedAtText = null;
    if (card.archivedAt !== null) {
      archivedAtText = <span>Archived {formatDeadline(card.archivedAt)}</span>;
    }

    let deadlineText = null;
    if (card.deadline !== null) {
      deadlineText = <span>Due {formatDeadline(card.deadline)}</span>;
    }

    let tagList = null;
    if (card.tags.length > 0) {
      tagList = (
        <ul className="flex flex-wrap gap-1">
          {card.tags.map(function (tag) {
            return (
              <li key={tag.id} className="rounded border border-peach bg-cream px-1.5 text-xs text-stone-700">
                {tag.name}
              </li>
            );
          })}
        </ul>
      );
    }

    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <span className="min-w-0 wrap-break-word font-medium text-stone-800">{card.title}</span>
          {priorityBadge}
        </div>
        <div className="flex flex-wrap gap-x-3 text-xs text-stone-600">
          {archivedAtText}
          {deadlineText}
        </div>
        {tagList}
      </div>
    );
  }

  function renderCardActions(card: ArchivedKanbanCard) {
    const isBusy = busyCardId === card.id;
    const anyBusy = busyCardId !== null;

    if (confirmingDeleteId === card.id) {
      let deleteLabel: string;
      if (isBusy) {
        deleteLabel = "Deleting...";
      } else {
        deleteLabel = "Delete for good";
      }
      return (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="mr-auto text-sm text-stone-600">Delete this card? This cannot be undone.</span>
          <button
            type="button"
            onClick={() => setConfirmingDeleteId(null)}
            disabled={isBusy}
            className={secondaryButtonClass}
          >
            Cancel
          </button>
          <button type="button" onClick={() => handleDelete(card.id)} disabled={anyBusy} className={primaryButtonClass}>
            {deleteLabel}
          </button>
        </div>
      );
    }

    // Without columns there is nowhere to put the card back.
    if (columns.length === 0) {
      return (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="mr-auto text-sm text-stone-500">Add a column to the board to restore this card.</span>
          <button
            type="button"
            onClick={() => setConfirmingDeleteId(card.id)}
            disabled={anyBusy}
            className={secondaryButtonClass}
          >
            Delete
          </button>
        </div>
      );
    }

    let restoreLabel: string;
    if (isBusy) {
      restoreLabel = "Restoring...";
    } else {
      restoreLabel = "Restore";
    }

    let selectedColumnId = chosenColumnId(card.id);
    if (selectedColumnId === null) {
      selectedColumnId = columns[0].id;
    }

    return (
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`archive-column-${card.id}`} className="text-sm text-stone-600">
          Restore to
        </label>
        <select
          id={`archive-column-${card.id}`}
          value={selectedColumnId}
          onChange={(e) => handleColumnChange(card.id, Number(e.target.value))}
          disabled={anyBusy}
          className="min-w-0 flex-1 rounded border border-peach bg-cream px-2 py-1 text-sm text-stone-800 transition-colors duration-200 focus:border-accent focus:outline-none disabled:opacity-60"
        >
          {columns.map(function (column) {
            return (
              <option key={column.id} value={column.id}>
                {column.title}
              </option>
            );
          })}
        </select>
        <button type="button" onClick={() => handleRestore(card.id)} disabled={anyBusy} className={primaryButtonClass}>
          {restoreLabel}
        </button>
        <button
          type="button"
          onClick={() => setConfirmingDeleteId(card.id)}
          disabled={anyBusy}
          className={secondaryButtonClass}
        >
          Delete
        </button>
      </div>
    );
  }

  return (
    <Modal titleId="kanban-archive-title" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 id="kanban-archive-title" className="text-lg font-semibold text-stone-800">
            Archived cards
          </h2>
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Close
          </button>
        </div>
        <p className="text-sm text-stone-600">
          Archived cards are not in any column. Restoring a card puts it at the bottom of the chosen column.
        </p>
        {errorMessage}
        {content}
      </div>
    </Modal>
  );
}
