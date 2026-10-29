"use client";

import { SubmitEvent, useState, useTransition } from "react";
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { generateKeyBetween } from "fractional-indexing";
import type { KanbanColumn } from "@/lib/types";
import {
  createKanbanColumnAction,
  updateKanbanColumnPositionAction,
  updateKanbanColumnTitleAction,
} from "@/app/kanban-module/[kanbanId]/actions";

// Same limit as the backend, used here only to hide the form. The backend still checks it.
const MAX_COLUMNS = 5;

// Fractional index keys must be compared by code point, localeCompare would break the order.
function byPosition(a: KanbanColumn, b: KanbanColumn) {
  if (a.position < b.position) return -1;
  if (a.position > b.position) return 1;
  return 0;
}

const inputClass =
  "rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 focus:border-accent focus:outline-none transition-colors duration-200";

function SortableColumn({
  column,
  onRenamed,
}: {
  column: KanbanColumn;
  onRenamed: (columnId: number, title: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(column.title);
  const [renameError, setRenameError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  // Dragging is turned off while the title is edited, so selecting text in the input does not move the column.
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: column.id,
    disabled: editing,
  });

  function startEditing() {
    setDraft(column.title);
    setRenameError(null);
    setEditing(true);
  }

  function cancelEditing() {
    setEditing(false);
    setRenameError(null);
  }

  function handleRename(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const newTitle = draft.trim();
    if (!newTitle) return;

    // Nothing changed, so there is no need to call the backend.
    if (newTitle === column.title) {
      setEditing(false);
      return;
    }

    startSaving(async () => {
      const result = await updateKanbanColumnTitleAction(column.id, newTitle);
      if (!result.ok) {
        setRenameError(result.message);
        return;
      }
      onRenamed(column.id, result.column.title);
      setEditing(false);
      setRenameError(null);
    });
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
        <form onSubmit={handleRename} className="flex flex-col gap-2 border-b border-peach px-3 py-2">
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
            <span className="text-xs text-stone-600">
              {column.wipLimit === null ? "0" : `0 / ${column.wipLimit}`}
            </span>
            <button
              type="button"
              onClick={startEditing}
              className="rounded px-1.5 py-0.5 text-xs text-stone-600 transition-colors duration-200 hover:bg-peach hover:text-stone-800"
            >
              Rename
            </button>
          </div>
        </div>
      )}
      <div className="flex-1 overflow-y-auto p-3 text-sm text-stone-500">No tasks</div>
    </div>
  );
}

export default function KanbanBoardColumns({
  kanbanBoardId,
  columns,
}: {
  kanbanBoardId: number;
  columns: KanbanColumn[];
}) {
  // The backend returns columns in database order, so they are sorted by position here.
  const [orderedColumns, setOrderedColumns] = useState(() => [...columns].sort(byPosition));
  const [title, setTitle] = useState("");
  const [wipLimit, setWipLimit] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [isAdding, startAdding] = useTransition();
  const [orderError, setOrderError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = orderedColumns.findIndex((c) => c.id === active.id);
    const newIndex = orderedColumns.findIndex((c) => c.id === over.id);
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

    setOrderError(result.message);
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

  // Only the title is replaced, so a position changed by a drag in the meantime is kept.
  function handleRenamed(columnId: number, title: string) {
    setOrderedColumns((current) => current.map((c) => (c.id === columnId ? { ...c, title } : c)));
  }

  return (
    <>
      {orderError && (
        <p role="alert" className="mb-3 rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
          {orderError} The column was moved back to its previous place.
        </p>
      )}
      <DndContext id="kanban-columns" sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={orderedColumns.map((c) => c.id)} strategy={horizontalListSortingStrategy}>
          <div className="flex h-[calc(100dvh-12rem)] min-h-80 gap-3 overflow-x-auto pb-2">
            {orderedColumns.map((column) => (
              <SortableColumn key={column.id} column={column} onRenamed={handleRenamed} />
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
      </DndContext>
    </>
  );
}
