"use client";

import { SubmitEvent, useRef, useState, useTransition } from "react";
import {
  CollisionDetection,
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  UniqueIdentifier,
  closestCenter,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { generateKeyBetween } from "fractional-indexing";
import type { KanbanCard, KanbanCardPriority, KanbanColumn, Tag } from "@/lib/types";
import { KanbanCardView, SortableKanbanCard, cardDndId } from "@/components/features/KanbanCardView";
import AddKanbanCardForm from "@/components/features/AddKanbanCardForm";
import KanbanCardDetails, { type KanbanCardTextChanges } from "@/components/features/KanbanCardDetails";
import DeleteKanbanColumnModal from "@/components/features/DeleteKanbanColumnModal";
import KanbanArchiveModal from "@/components/features/KanbanArchiveModal";
import TrashIcon from "@/components/ui/TrashIcon";
import TagFilter from "@/components/ui/TagFilter";
import { matchesTagFilter } from "@/lib/tagFilter";
import {
  createKanbanColumnAction,
  updateKanbanColumnPositionAction,
  moveKanbanCardAction,
  updateKanbanColumnTitleAction,
  updateKanbanColumnWipLimitAction,
} from "@/app/kanban-module/[kanbanId]/actions";

// Same limit as the backend, used here only to hide the form. The backend still checks it.
const MAX_COLUMNS = 5;

// Same WIP limits as the backend, checked here only to show a message before sending. The backend still checks them.
const MIN_WIP_LIMIT = 1;
const MAX_WIP_LIMIT = 25;

// The text of the WIP field as it is shown in the edit form: an empty field means "no limit".
function wipLimitToText(wipLimit: number | null): string {
  if (wipLimit === null) {
    return "";
  }
  return String(wipLimit);
}

// Fractional index keys must be compared by code point, localeCompare would break the order.
function byPosition(a: { position: string }, b: { position: string }) {
  if (a.position < b.position) return -1;
  if (a.position > b.position) return 1;
  return 0;
}

// Columns and cards share one DndContext, so their drag ids get a prefix to keep them apart.
const columnDndId = (columnId: number) => `column-${columnId}`;

// Splits "card-12" into its type and id.
function parseDndId(dndId: UniqueIdentifier) {
  const text = String(dndId);
  const dash = text.indexOf("-");
  return { type: text.slice(0, dash) as "column" | "card", id: Number(text.slice(dash + 1)) };
}

// Sorted by name, the same order the backend uses for the tags of a card.
function byName(a: Tag, b: Tag): number {
  return a.name.localeCompare(b.name);
}

const inputClass =
  "rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 focus:border-accent focus:outline-none transition-colors duration-200";

function SortableColumn({
  column,
  cards,
  visibleCards,
  onRenamed,
  onWipLimitChanged,
  onCardAdded,
  onCardOpen,
  onDeleteClick,
}: {
  column: KanbanColumn;
  // All cards of the column, used for the WIP count and the position of a new card.
  cards: KanbanCard[];
  // The cards of the column that match the tag filter. Only these are drawn and can be dragged.
  visibleCards: KanbanCard[];
  onRenamed: (columnId: number, title: string) => void;
  onWipLimitChanged: (columnId: number, wipLimit: number | null) => void;
  onCardAdded: (card: KanbanCard) => void;
  onCardOpen: (cardId: number) => void;
  // Opens the "Delete column" dialog. The board shows it, outside the columns.
  onDeleteClick: (columnId: number) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(column.title);
  // The WIP field of the edit form, an empty text means "no limit".
  const [wipDraft, setWipDraft] = useState(wipLimitToText(column.wipLimit));
  const [renameError, setRenameError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  // Dragging is turned off while the title is edited, so selecting text in the input does not move the column.
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: columnDndId(column.id),
    disabled: editing,
  });

  function startEditing() {
    setDraft(column.title);
    setWipDraft(wipLimitToText(column.wipLimit));
    setRenameError(null);
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setRenameError(null);
  }

  // Saves the title and the WIP limit. The backend has one endpoint for each, so only the changed ones are called.
  function handleSaveEdit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const newTitle = draft.trim();
    if (newTitle === "") {
      return;
    }

    let newWipLimit: number | null = null;
    const wipText = wipDraft.trim();
    if (wipText !== "") {
      newWipLimit = Number(wipText);
      if (!Number.isInteger(newWipLimit) || newWipLimit < MIN_WIP_LIMIT || newWipLimit > MAX_WIP_LIMIT) {
        setRenameError(`The WIP limit has to be a whole number between ${MIN_WIP_LIMIT} and ${MAX_WIP_LIMIT}, or empty for no limit.`);
        return;
      }
    }

    const titleChanged = newTitle !== column.title;
    const wipLimitChanged = newWipLimit !== column.wipLimit;

    // Nothing changed, so there is no need to call the backend.
    if (!titleChanged && !wipLimitChanged) {
      setEditing(false);
      return;
    }

    startSaving(async () => {
      if (titleChanged) {
        const titleResult = await updateKanbanColumnTitleAction(column.id, newTitle);
        if (!titleResult.ok) {
          setRenameError(titleResult.message);
          return;
        }
        onRenamed(column.id, titleResult.column.title);
      }

      if (wipLimitChanged) {
        const wipResult = await updateKanbanColumnWipLimitAction(column.id, newWipLimit);
        if (!wipResult.ok) {
          // The title may already be saved, the form stays open so the limit can be corrected.
          setRenameError(wipResult.message);
          return;
        }
        onWipLimitChanged(column.id, wipResult.column.wipLimit);
      }

      setEditing(false);
      setRenameError(null);
    });
  }

  // Shown at the end of the list: "No tasks" for an empty column, or how many cards the tag filter hides.
  const hiddenCardCount = cards.length - visibleCards.length;
  let listFooter = null;
  if (cards.length === 0) {
    listFooter = <li className="text-sm text-stone-500">No tasks</li>;
  } else if (hiddenCardCount === 1) {
    listFooter = <li className="text-xs text-stone-500">1 task hidden by the tag filter</li>;
  } else if (hiddenCardCount > 1) {
    listFooter = <li className="text-xs text-stone-500">{hiddenCardCount} tasks hidden by the tag filter</li>;
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`flex w-64 shrink-0 flex-col rounded-md border bg-sand ${
        isDragging ? "z-10 border-accent opacity-80" : "border-peach"
      }`}
    >
      {editing ? (
        <form onSubmit={handleSaveEdit} className="flex flex-col gap-2 border-b border-peach px-3 py-2">
          {renameError && (
            <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
              {renameError}
            </p>
          )}
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") cancelEditing();
            }}
            maxLength={255}
            autoFocus
            aria-label="Column title"
            className={inputClass}
          />
          <label className="flex items-center justify-between gap-2 text-xs text-stone-600">
            WIP limit
            <input
              type="number"
              value={wipDraft}
              onChange={(e) => setWipDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") cancelEditing();
              }}
              placeholder="No limit"
              min={MIN_WIP_LIMIT}
              max={MAX_WIP_LIMIT}
              className={`${inputClass} w-24`}
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={cancelEditing}
              disabled={isSaving}
              className="rounded-md border border-peach bg-sand px-2.5 py-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!draft.trim() || isSaving}
              className="rounded-md bg-accent px-2.5 py-1 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      ) : (
        // The header is the drag handle. setActivatorNodeRef makes keyboard dragging start only when the
        // header itself is focused, so pressing Enter on the Rename button does not pick the column up.
        <div
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          className="flex cursor-grab items-center justify-between gap-2 border-b border-peach px-3 py-2 active:cursor-grabbing"
        >
          <span className="min-w-0 wrap-break-word font-medium text-stone-800">{column.title}</span>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`text-xs ${
                column.wipLimit !== null && cards.length > column.wipLimit ? "font-medium text-red-700" : "text-stone-600"
              }`}
            >
              {column.wipLimit === null ? cards.length : `${cards.length} / ${column.wipLimit}`}
            </span>
            <button
              type="button"
              onClick={startEditing}
              className="rounded px-1.5 py-0.5 text-xs text-stone-600 transition-colors duration-200 hover:bg-peach hover:text-stone-800"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDeleteClick(column.id)}
              aria-label={`Delete column ${column.title}`}
              title="Delete column"
              className="rounded p-1 text-stone-500 transition-colors duration-200 hover:bg-red-500/10 hover:text-red-700"
            >
              <TrashIcon className="h-3.5 w-3.5" />
            </button>
            {/* The fractional index key the column is sorted by, e.g. "a0". */}
            <span title="Position" className="font-mono text-xs text-stone-500">
              {column.position}
            </span>
          </div>
        </div>
      )}
      {/* The whole column is a drop target (setNodeRef above), so a card can be dropped into an empty column too. */}
      <SortableContext items={visibleCards.map((c) => cardDndId(c.id))} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-1 flex-col gap-2 overflow-y-auto p-3">
          {visibleCards.map((card) => (
            <SortableKanbanCard key={card.id} card={card} onOpen={onCardOpen} />
          ))}
          {listFooter}
        </ul>
      </SortableContext>
      <AddKanbanCardForm columnId={column.id} lastPosition={cards.at(-1)?.position ?? null} onAdded={onCardAdded} />
    </div>
  );
}

export default function KanbanBoardColumns({
  kanbanBoardId,
  columns,
  cards: initialCards,
  allTags,
}: {
  kanbanBoardId: number;
  columns: KanbanColumn[];
  cards: KanbanCard[];
  // All tags of the user for the tag filter, null when they could not be loaded.
  allTags: Tag[] | null;
}) {
  // The backend returns columns in database order, so they are sorted by position here.
  const [orderedColumns, setOrderedColumns] = useState(() => [...columns].sort(byPosition));
  const [title, setTitle] = useState("");
  const [wipLimit, setWipLimit] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [isAdding, startAdding] = useTransition();
  const [orderError, setOrderError] = useState<string | null>(null);

  // Cards come from the backend in database order, so they are sorted by position here, like the columns.
  // They are kept in one list; each card knows its column, and the order inside a column is the list order.
  const [cards, setCards] = useState(() => [...initialCards].sort(byPosition));
  const [activeCardId, setActiveCardId] = useState<number | null>(null);
  // The cards as they were when the drag started, so a cancelled drag can undo the moves made during it.
  const cardsBeforeDrag = useRef<KanbanCard[]>([]);
  // The card shown in the details dialog. Only the id is kept, so the dialog always shows the current card.
  const [openCardId, setOpenCardId] = useState<number | null>(null);
  // The column shown in the "Delete column" dialog, null while the dialog is closed.
  const [deletingColumnId, setDeletingColumnId] = useState<number | null>(null);
  // Tags chosen in the tag filter. Empty means all cards are shown.
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  // True while the archive of the board is shown.
  const [archiveOpen, setArchiveOpen] = useState(false);

  // Cards hidden by the tag filter stay in `cards`, so their columns and positions are kept and
  // they come back unchanged when the filter is cleared. Only the visible cards are drawn and can be
  // dragged. A dragged card gets a position between its neighbours in the full list, so the hidden
  // cards keep their place too.
  const visibleCards: KanbanCard[] = [];
  for (const card of cards) {
    if (matchesTagFilter(card.tags, selectedTagIds)) {
      visibleCards.push(card);
    }
  }

  // Splits a list of cards into the cards of one column, keeping their order.
  function cardsOfColumn(cardList: KanbanCard[], columnId: number): KanbanCard[] {
    const columnCards: KanbanCard[] = [];
    for (const card of cardList) {
      if (card.kanbanColumnId === columnId) {
        columnCards.push(card);
      }
    }
    return columnCards;
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  // A column only collides with other columns. A card first looks for the card under the pointer,
  // and if the pointer is over an empty part of a column, it picks the closest card in that column.
  const collisionDetection: CollisionDetection = (args) => {
    const columnTargets = args.droppableContainers.filter((c) => parseDndId(c.id).type === "column");
    if (parseDndId(args.active.id).type === "column") {
      return closestCenter({ ...args, droppableContainers: columnTargets });
    }

    // Keyboard dragging has no pointer, so the overlap with the dragged card is used instead.
    const pointerHits = pointerWithin(args);
    const hits = pointerHits.length > 0 ? pointerHits : rectIntersection(args);

    const cardHit = hits.find((hit) => parseDndId(hit.id).type === "card");
    if (cardHit) return [cardHit];

    const columnHit = hits.find((hit) => parseDndId(hit.id).type === "column");
    if (!columnHit) return [];

    const columnId = parseDndId(columnHit.id).id;
    // Hidden cards are not drawn, so only the visible ones can be drop targets.
    const cardIdsInColumn = visibleCards.filter((c) => c.kanbanColumnId === columnId).map((c) => cardDndId(c.id));
    if (cardIdsInColumn.length === 0) return [columnHit];

    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter((c) => cardIdsInColumn.includes(String(c.id))),
    });
  };

  function handleDragStart(event: DragStartEvent) {
    const { type, id } = parseDndId(event.active.id);
    if (type !== "card") return;
    cardsBeforeDrag.current = cards;
    setActiveCardId(id);
  }

  // Runs while a card is dragged. When it reaches another column it is moved there right away,
  // so that column makes room for it. Reordering inside one column is shown by dnd-kit itself.
  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over || parseDndId(active.id).type !== "card") return;

    const draggedId = parseDndId(active.id).id;
    const target = parseDndId(over.id);
    const draggedCard = cards.find((c) => c.id === draggedId);
    const overCard = target.type === "card" ? cards.find((c) => c.id === target.id) : undefined;
    const targetColumnId = target.type === "column" ? target.id : overCard?.kanbanColumnId;
    if (!draggedCard || targetColumnId === undefined || draggedCard.kanbanColumnId === targetColumnId) return;

    const otherCards = cards.filter((c) => c.id !== draggedId);
    let insertAt: number;
    if (overCard) {
      // Put the card above or below the hovered card, depending on which half of it the dragged card is.
      const draggedRect = active.rect.current.translated;
      const isBelow = draggedRect !== null && draggedRect.top > over.rect.top + over.rect.height / 2;
      insertAt = otherCards.findIndex((c) => c.id === overCard.id) + (isBelow ? 1 : 0);
    } else {
      // Over an empty part of the column, so the card goes to the end of it.
      insertAt = otherCards.findLastIndex((c) => c.kanbanColumnId === targetColumnId) + 1;
    }

    const movedCard = { ...draggedCard, kanbanColumnId: targetColumnId };
    setCards([...otherCards.slice(0, insertAt), movedCard, ...otherCards.slice(insertAt)]);
  }

  function handleDragCancel() {
    if (activeCardId === null) return;
    setCards(cardsBeforeDrag.current);
    setActiveCardId(null);
  }

  function handleCardDragEnd(cardId: number, overDndId: UniqueIdentifier | null) {
    setActiveCardId(null);

    // Dropped outside of any column, so everything goes back to how it was.
    if (overDndId === null) {
      setCards(cardsBeforeDrag.current);
      return;
    }

    // By now the card is already in the target column (see handleDragOver), so only the
    // order inside that column can still change.
    let movedCards = cards;
    const target = parseDndId(overDndId);
    if (target.type === "card" && target.id !== cardId) {
      const oldIndex = cards.findIndex((c) => c.id === cardId);
      const newIndex = cards.findIndex((c) => c.id === target.id);
      if (cards[oldIndex].kanbanColumnId === cards[newIndex].kanbanColumnId) {
        movedCards = arrayMove(cards, oldIndex, newIndex);
      }
    }

    const card = movedCards.find((c) => c.id === cardId)!;
    const columnCards = movedCards.filter((c) => c.kanbanColumnId === card.kanbanColumnId);
    const index = columnCards.findIndex((c) => c.id === cardId);

    const original = cardsBeforeDrag.current.find((c) => c.id === cardId)!;
    const originalIndex = cardsBeforeDrag.current
      .filter((c) => c.kanbanColumnId === original.kanbanColumnId)
      .findIndex((c) => c.id === cardId);
    if (card.kanbanColumnId === original.kanbanColumnId && index === originalIndex) {
      setCards(cardsBeforeDrag.current);
      return;
    }

    // Same idea as for columns: only the dragged card gets a new key, placed between its new neighbours.
    const before = columnCards[index - 1]?.position ?? null;
    const after = columnCards[index + 1]?.position ?? null;
    const newPosition = generateKeyBetween(before, after);

    // Show the new order right away and save it in the background.
    setCards(movedCards.map((c) => (c.id === cardId ? { ...c, position: newPosition } : c)));
    setOrderError(null);
    saveCardPosition(cardId, original, card.kanbanColumnId, newPosition);
  }

  async function saveCardPosition(cardId: number, original: KanbanCard, newColumnId: number, newPosition: string) {
    const result = await moveKanbanCardAction(cardId, newColumnId, newPosition);
    if (result.ok) return;

    setOrderError(`${result.message} The card was moved back to its previous place.`);
    // Move the card back, unless it has been dragged again while this request was running.
    // Sorting the whole list by position also restores the order inside every column.
    setCards((current) =>
      current
        .map((c) =>
          c.id === cardId && c.kanbanColumnId === newColumnId && c.position === newPosition
            ? { ...c, kanbanColumnId: original.kanbanColumnId, position: original.position }
            : c,
        )
        .sort(byPosition),
    );
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    const draggedItem = parseDndId(active.id);
    if (draggedItem.type === "card") {
      handleCardDragEnd(draggedItem.id, over?.id ?? null);
      return;
    }

    if (!over || active.id === over.id) return;

    const oldIndex = orderedColumns.findIndex((c) => c.id === draggedItem.id);
    const newIndex = orderedColumns.findIndex((c) => c.id === parseDndId(over.id).id);
    const moved = arrayMove(orderedColumns, oldIndex, newIndex);

    // Only the dragged column gets a new key, placed between its new neighbours.
    const dragged = moved[newIndex];
    const before = moved[newIndex - 1]?.position ?? null;
    const after = moved[newIndex + 1]?.position ?? null;
    const newPosition = generateKeyBetween(before, after);
    moved[newIndex] = { ...dragged, position: newPosition };

    // Show the new order right away and save it in the background.
    setOrderedColumns(moved);
    setOrderError(null);
    saveColumnPosition(dragged.id, dragged.position, newPosition);
  }

  async function saveColumnPosition(columnId: number, oldPosition: string, newPosition: string) {
    const result = await updateKanbanColumnPositionAction(columnId, newPosition);
    if (result.ok) return;

    setOrderError(`${result.message} The column was moved back to its previous place.`);
    // Move the column back, unless it has been dragged again while this request was running.
    setOrderedColumns((current) =>
      current
        .map((c) => (c.id === columnId && c.position === newPosition ? { ...c, position: oldPosition } : c))
        .sort(byPosition),
    );
  }

  function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;

    // New columns go to the right end, so their key is placed after the current last column.
    const position = generateKeyBetween(orderedColumns.at(-1)?.position ?? null, null);
    const limit = wipLimit === "" ? null : Number(wipLimit);

    startAdding(async () => {
      const result = await createKanbanColumnAction(kanbanBoardId, title, limit, position);
      if (!result.ok) {
        setAddError(result.message);
        return;
      }
      // Use the column returned by the backend, so it has the real database id.
      setOrderedColumns((current) => [...current, result.column]);
      setTitle("");
      setWipLimit("");
      setAddError(null);
    });
  }

  const activeCard = cards.find((c) => c.id === activeCardId) ?? null;
  const openCard = cards.find((c) => c.id === openCardId) ?? null;

  // Only the title is replaced, so a position changed by a drag in the meantime is kept.
  function handleRenamed(columnId: number, title: string) {
    setOrderedColumns((current) => current.map((c) => (c.id === columnId ? { ...c, title } : c)));
  }

  // Only the WIP limit is replaced, for the same reason as above.
  function handleWipLimitChanged(columnId: number, wipLimit: number | null) {
    setOrderedColumns(function (current: KanbanColumn[]): KanbanColumn[] {
      const updatedColumns: KanbanColumn[] = [];
      for (const column of current) {
        if (column.id === columnId) {
          updatedColumns.push({ ...column, wipLimit: wipLimit });
        } else {
          updatedColumns.push(column);
        }
      }
      return updatedColumns;
    });
  }

  // Only title/description are merged, so a column or position changed by a drag in the meantime is kept.
  function handleCardTextChange(cardId: number, changes: KanbanCardTextChanges) {
    setCards((current) => current.map((c) => (c.id === cardId ? { ...c, ...changes } : c)));
  }

  // Only the deadline is replaced, so a column or position changed by a drag in the meantime is kept.
  function handleCardDeadlineChange(cardId: number, deadline: string | null) {
    setCards(function (current: KanbanCard[]): KanbanCard[] {
      const updatedCards: KanbanCard[] = [];
      for (const card of current) {
        if (card.id === cardId) {
          updatedCards.push({ ...card, deadline: deadline });
        } else {
          updatedCards.push(card);
        }
      }
      return updatedCards;
    });
  }

  // Only the priority is replaced, so a column or position changed by a drag in the meantime is kept.
  function handleCardPriorityChange(cardId: number, priority: KanbanCardPriority | null) {
    setCards(function (current: KanbanCard[]): KanbanCard[] {
      const updatedCards: KanbanCard[] = [];
      for (const card of current) {
        if (card.id === cardId) {
          updatedCards.push({ ...card, priority: priority });
        } else {
          updatedCards.push(card);
        }
      }
      return updatedCards;
    });
  }

  // Adds or removes a single tag on the card shown in the dialog. Only that one tag is changed (not the whole
  // list replaced), so when two quick clicks are saved at the same time, undoing one of them keeps the other.
  // setCards is given a function so it works on the newest cards, even if a drag changed them in the meantime.
  function handleAddCardTag(cardId: number, tag: Tag) {
    setCards(function (current: KanbanCard[]): KanbanCard[] {
      const updatedCards: KanbanCard[] = [];
      for (const card of current) {
        if (card.id !== cardId) {
          updatedCards.push(card);
          continue;
        }

        const newTags: Tag[] = [];
        for (const existingTag of card.tags) {
          if (existingTag.id !== tag.id) {
            newTags.push(existingTag);
          }
        }
        newTags.push(tag);
        newTags.sort(byName);
        // { ...card, tags: newTags } is a copy of the card with a new tags list. React only notices the change
        // when the state contains a new object.
        updatedCards.push({ ...card, tags: newTags });
      }
      return updatedCards;
    });
  }

  function handleRemoveCardTag(cardId: number, tagId: number) {
    setCards(function (current: KanbanCard[]): KanbanCard[] {
      const updatedCards: KanbanCard[] = [];
      for (const card of current) {
        if (card.id !== cardId) {
          updatedCards.push(card);
          continue;
        }

        const newTags: Tag[] = [];
        for (const existingTag of card.tags) {
          if (existingTag.id !== tagId) {
            newTags.push(existingTag);
          }
        }
        updatedCards.push({ ...card, tags: newTags });
      }
      return updatedCards;
    });
  }

  // Appending to the end of the list also puts the card at the end of its column.
  function handleCardAdded(card: KanbanCard) {
    setCards((current) => [...current, card]);
  }

  // Called by the details dialog after the backend deleted the card: removes it from the board
  // and closes the dialog, which would otherwise show a card that no longer exists.
  // setCards is given a function so it works on the newest cards, even if they changed in the meantime.
  function handleCardDeleted(cardId: number) {
    setCards(function (current: KanbanCard[]): KanbanCard[] {
      const remainingCards: KanbanCard[] = [];
      for (const card of current) {
        if (card.id !== cardId) {
          remainingCards.push(card);
        }
      }
      return remainingCards;
    });
    setOpenCardId(null);
  }

  // Called by the details dialog after the backend archived the card. An archived card is not in any column,
  // so it leaves the board the same way as a deleted card. It can be brought back from the archive.
  function handleCardArchived(cardId: number) {
    handleCardDeleted(cardId);
  }

  // Called by the archive after the backend restored a card. Its position was calculated after the last
  // card of its column, so appending it to the end of the list also puts it at the end of that column.
  function handleCardRestored(card: KanbanCard) {
    setCards(function (current: KanbanCard[]): KanbanCard[] {
      const updatedCards: KanbanCard[] = [];
      for (const existingCard of current) {
        updatedCards.push(existingCard);
      }
      updatedCards.push(card);
      return updatedCards;
    });
  }

  // Called by the "Delete column" dialog after the backend deleted the column.
  // The backend deleted the column's cards too, so they are removed from the board as well.
  function handleColumnDeleted(columnId: number) {
    setOrderedColumns(function (current: KanbanColumn[]): KanbanColumn[] {
      const remainingColumns: KanbanColumn[] = [];
      for (const column of current) {
        if (column.id !== columnId) {
          remainingColumns.push(column);
        }
      }
      return remainingColumns;
    });
    setCards(function (current: KanbanCard[]): KanbanCard[] {
      const remainingCards: KanbanCard[] = [];
      for (const card of current) {
        if (card.kanbanColumnId !== columnId) {
          remainingCards.push(card);
        }
      }
      return remainingCards;
    });
    setDeletingColumnId(null);
  }

  let archiveModal = null;
  if (archiveOpen) {
    archiveModal = (
      <KanbanArchiveModal
        kanbanBoardId={kanbanBoardId}
        columns={orderedColumns}
        cards={cards}
        onRestored={handleCardRestored}
        onClose={() => setArchiveOpen(false)}
      />
    );
  }

  // The dialog needs the column and the number of its cards.
  let deleteColumnModal = null;
  if (deletingColumnId !== null) {
    let deletingColumn: KanbanColumn | null = null;
    for (const column of orderedColumns) {
      if (column.id === deletingColumnId) {
        deletingColumn = column;
      }
    }

    let deletingColumnCardCount = 0;
    for (const card of cards) {
      if (card.kanbanColumnId === deletingColumnId) {
        deletingColumnCardCount = deletingColumnCardCount + 1;
      }
    }

    if (deletingColumn !== null) {
      deleteColumnModal = (
        <DeleteKanbanColumnModal
          column={deletingColumn}
          cardCount={deletingColumnCardCount}
          onDeleted={handleColumnDeleted}
          onClose={() => setDeletingColumnId(null)}
        />
      );
    }
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <TagFilter
            tags={allTags}
            selectedTagIds={selectedTagIds}
            onChange={setSelectedTagIds}
            shownCount={visibleCards.length}
            totalCount={cards.length}
            itemName="cards"
          />
        </div>
        <button
          type="button"
          onClick={() => setArchiveOpen(true)}
          className="shrink-0 rounded-md border border-peach bg-sand px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach"
        >
          Archived cards
        </button>
      </div>
      {orderError && (
        <p role="alert" className="mb-3 rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
          {orderError}
        </p>
      )}
      <DndContext
        id="kanban-board"
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext items={orderedColumns.map((c) => columnDndId(c.id))} strategy={horizontalListSortingStrategy}>
          <div className="flex h-[calc(100dvh-15rem)] min-h-80 gap-3 overflow-x-auto pb-2">
            {orderedColumns.map((column) => (
              <SortableColumn
                key={column.id}
                column={column}
                cards={cardsOfColumn(cards, column.id)}
                visibleCards={cardsOfColumn(visibleCards, column.id)}
                onRenamed={handleRenamed}
                onWipLimitChanged={handleWipLimitChanged}
                onCardAdded={handleCardAdded}
                onCardOpen={setOpenCardId}
                onDeleteClick={setDeletingColumnId}
              />
            ))}

            <div className="w-64 shrink-0 self-start rounded-md border border-dashed border-peach bg-sand p-3">
              {orderedColumns.length >= MAX_COLUMNS ? (
                <p className="text-sm text-stone-500">A board can have at most {MAX_COLUMNS} columns.</p>
              ) : (
                <form onSubmit={handleAdd} className="flex flex-col gap-2">
                  {addError && (
                    <p role="alert" className="rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
                      {addError}
                    </p>
                  )}
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Column title"
                    maxLength={255}
                    aria-label="Column title"
                    className={inputClass}
                  />
                  <input
                    type="number"
                    value={wipLimit}
                    onChange={(e) => setWipLimit(e.target.value)}
                    placeholder="WIP limit (optional)"
                    min={1}
                    max={25}
                    aria-label="WIP limit"
                    className={inputClass}
                  />
                  <button
                    type="submit"
                    disabled={!title.trim() || isAdding}
                    className="self-end rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isAdding ? "Adding..." : "Add column"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </SortableContext>

        {/* A dragged card is drawn here, above the board, so the scrollable column does not cut it off.
            Columns have no overlay, they are moved in place like before. */}
        <DragOverlay>
          {activeCard ? <KanbanCardView card={activeCard} lifted /> : null}
        </DragOverlay>
      </DndContext>

      {/* Rendered outside the columns, so pressing the mouse inside the dialog cannot start dragging a card. */}
      {openCard && (
        <KanbanCardDetails
          card={openCard}
          columnTitle={orderedColumns.find((c) => c.id === openCard.kanbanColumnId)?.title ?? null}
          onTextChange={handleCardTextChange}
          onDeadlineChange={handleCardDeadlineChange}
          onPriorityChange={handleCardPriorityChange}
          onAddTag={handleAddCardTag}
          onRemoveTag={handleRemoveCardTag}
          onDeleted={handleCardDeleted}
          onArchived={handleCardArchived}
          onClose={() => setOpenCardId(null)}
        />
      )}
      {/* Also outside the columns, like the card details above. */}
      {deleteColumnModal}
      {archiveModal}
    </>
  );
}
