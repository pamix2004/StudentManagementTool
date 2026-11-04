"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { KanbanCard, KanbanCardPriority } from "@/lib/types";

// Columns and cards share one DndContext, so their drag ids get a prefix to keep them apart.
export const cardDndId = (cardId: number) => `card-${cardId}`;

export const PRIORITY_BADGE: Record<KanbanCardPriority, { label: string; className: string }> = {
  low: { label: "Low", className: "border-green-600/30 bg-green-500/10 text-green-700" },
  medium: { label: "Medium", className: "border-amber-600/30 bg-amber-500/10 text-amber-700" },
  high: { label: "High", className: "border-red-600/30 bg-red-500/10 text-red-700" },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// The date is read straight from the string instead of using Date, so the server and the browser
// always print the same text (no time zone or locale differences that would break hydration).
export function formatDeadline(deadline: string) {
  const [datePart, timePart = ""] = deadline.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}, ${timePart.slice(0, 5)}`;
}

// Only the look of a card. It is used in the column and, while dragging, in the drag overlay.
export function KanbanCardView({ card, lifted = false }: { card: KanbanCard; lifted?: boolean }) {
  const badge = card.priority ? PRIORITY_BADGE[card.priority] : null;

  let tagsRow = null;
  if (card.tags.length > 0) {
    tagsRow = (
      <ul className="mt-2 flex flex-wrap gap-1">
        {card.tags.map(function (tag) {
          return (
            <li key={tag.id} className="rounded border border-peach bg-sand px-1.5 py-0.5 text-xs text-stone-600">
              {tag.name}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div
      className={`rounded-md border bg-cream px-3 py-2 text-sm ${
        lifted ? "cursor-grabbing border-accent shadow-md" : "border-peach shadow-sm hover:border-accent/50"
      } transition-colors duration-200`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 wrap-break-word font-medium text-stone-800">{card.title}</p>
        {/* The fractional index key the card is sorted by, e.g. "a0". */}
        <span title="Position" className="shrink-0 font-mono text-xs text-stone-500">
          {card.position}
        </span>
      </div>
      {card.description && <p className="mt-1 line-clamp-2 text-stone-600">{card.description}</p>}
      {(badge || card.deadline) && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
          {badge && <span className={`rounded border px-1.5 py-0.5 ${badge.className}`}>{badge.label}</span>}
          {card.deadline && <span className="text-stone-600">Due {formatDeadline(card.deadline)}</span>}
        </div>
      )}
      {tagsRow}
    </div>
  );
}

export function SortableKanbanCard({ card, onOpen }: { card: KanbanCard; onOpen: (cardId: number) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: cardDndId(card.id),
  });

  return (
    // While dragging, the card follows the pointer in the drag overlay, so this one stays
    // behind as a faded placeholder that shows where the card will be dropped.
    // A click opens the card. dnd-kit swallows the click that ends a drag, so dropping a card does not open it.
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={() => onOpen(card.id)}
      // On the keyboard Enter opens the card and Space picks it up for dragging. During a keyboard
      // drag Enter drops the card, so it is passed on to dnd-kit then instead.
      onKeyDown={(e) => {
        if (e.key === "Enter" && !isDragging) {
          e.preventDefault();
          onOpen(card.id);
          return;
        }
        listeners?.onKeyDown?.(e);
      }}
      className={`cursor-grab rounded-md focus-visible:outline-2 focus-visible:outline-accent ${isDragging ? "opacity-40" : ""}`}
    >
      <KanbanCardView card={card} />
    </li>
  );
}
