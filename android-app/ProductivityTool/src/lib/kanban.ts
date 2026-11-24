import { generateKeyBetween } from "fractional-indexing";
import { parseLocalDateTime } from "@/lib/calendarDates";
import type { KanbanCardPriority } from "@/lib/types";

// Same limit as the backend, used here only to hide the "add column" form. The backend still checks it.
export const MAX_COLUMNS = 5;

// Same limits as the backend.
export const MAX_TITLE_LENGTH = 255;
export const MAX_DESCRIPTION_LENGTH = 65535;
export const MIN_WIP_LIMIT = 1;
export const MAX_WIP_LIMIT = 25;

// Fractional index keys must be compared by code point, localeCompare would break the order.
export function byPosition(a: { position: string }, b: { position: string }) {
  if (a.position < b.position) return -1;
  if (a.position > b.position) return 1;
  return 0;
}

export const PRIORITIES: KanbanCardPriority[] = ["low", "medium", "high"];

// Same colours as the priority badges on the website.
export const PRIORITY_BADGE: Record<KanbanCardPriority, { label: string; color: string; backgroundColor: string }> = {
  low: { label: "Low", color: "#15803D", backgroundColor: "#E7F5EC" },
  medium: { label: "Medium", color: "#B45309", backgroundColor: "#FCF1DE" },
  high: { label: "High", color: "#B91C1C", backgroundColor: "#FBEAE8" },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-11-05T18:00:00" -> "5 Nov 2026, 18:00", the same text as on the website.
export function formatDeadline(deadline: string) {
  const [datePart, timePart = ""] = deadline.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}, ${timePart.slice(0, 5)}`;
}

// True when the deadline, e.g. "2026-11-05T18:00:00", is before "now".
// The backend stores it without a time zone, so it is read as the phone's local time.
export function isDeadlinePassed(deadline: string, now: Date): boolean {
  return parseLocalDateTime(deadline).getTime() < now.getTime();
}

// Called after a drag with the list in its new order. Only the dragged item gets a new key,
// placed between the keys of its new neighbours, so no other item has to be saved.
export function positionAfterDrag(ordered: { position: string }[], toIndex: number) {
  const before = ordered[toIndex - 1]?.position ?? null;
  const after = ordered[toIndex + 1]?.position ?? null;
  return generateKeyBetween(before, after);
}
