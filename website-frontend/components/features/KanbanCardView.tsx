"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useEffect, useState } from "react";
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

// True when the deadline, e.g. "2026-11-05T18:00:00", is before "now".
// The backend stores the deadline without a time zone, so it is read as the user's local time.
export function isDeadlinePassed(deadline: string, now: Date): boolean {
  const dateAndTime = deadline.split("T");
  const dateParts = dateAndTime[0].split("-");
  let hours = 0;
  let minutes = 0;
  if (dateAndTime.length > 1) {
    const timeParts = dateAndTime[1].split(":");
    hours = Number(timeParts[0]);
    minutes = Number(timeParts[1]);
  }

  const deadlineDate = new Date(Number(dateParts[0]), Number(dateParts[1]) - 1, Number(dateParts[2]), hours, minutes);
  return deadlineDate.getTime() < now.getTime();
}

// How often a card shown on the board checks whether its deadline has passed.
const OVERDUE_CHECK_INTERVAL_MS = 30000;

// Only the look of a card. It is used in the column and, while dragging, in the drag overlay.
export function KanbanCardView({ card, lifted = false }: { card: KanbanCard; lifted?: boolean }) {
  const badge = card.priority ? PRIORITY_BADGE[card.priority] : null;

  // The current time, used to check whether the deadline has passed. It stays null on the server and is
  // set only in the browser, after the page has loaded: the server may use another time zone,
  // and a different result there would break hydration.
  const [now, setNow] = useState<Date | null>(null);
  const hasDeadline = card.deadline !== null;

  // Only cards with a deadline need the time. While such a card is on the screen the time is read
  // again every 30 seconds, so the card turns red on its own when the deadline passes.
  useEffect(
    function () {
      if (!hasDeadline) {
        return;
      }

      function readTime(): void {
        setNow(new Date());
      }

      readTime();
      const intervalId = window.setInterval(readTime, OVERDUE_CHECK_INTERVAL_MS);
      return function () {
        window.clearInterval(intervalId);
      };
    },
    [hasDeadline],
  );

  let overdue = false;
  if (card.deadline !== null && now !== null) {
    overdue = isDeadlinePassed(card.deadline, now);
  }

  // A card after its deadline gets a light red background, so it stands out on the board.
  let cardColorClass: string;
  if (lifted) {
    cardColorClass = "cursor-grabbing border-accent shadow-md";
  } else if (overdue) {
    cardColorClass = "border-red-300 shadow-sm hover:border-red-400";
  } else {
    cardColorClass = "border-peach shadow-sm hover:border-accent/50";
  }

  let backgroundClass: string;
  if (overdue) {
    backgroundClass = "bg-red-50";
  } else {
    backgroundClass = "bg-cream";
  }

  let deadlineText = null;
  if (card.deadline !== null) {
    if (overdue) {
      deadlineText = (
        <span className="font-medium text-red-700">Overdue: {formatDeadline(card.deadline)}</span>
      );
    } else {
      deadlineText = <span className="text-stone-600">Due {formatDeadline(card.deadline)}</span>;
    }
  }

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
    <div className={`rounded-md border px-3 py-2 text-sm ${backgroundClass} ${cardColorClass} transition-colors duration-200`}>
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
          {deadlineText}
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
