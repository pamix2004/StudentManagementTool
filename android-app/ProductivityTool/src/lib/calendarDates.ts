// The backend stores calendar times without a timezone, as the user's local wall-clock time,
// e.g. "2026-11-02T10:00:00". These helpers convert between such strings and Date objects.

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

// toISOString() cannot be used here, it would convert the time to UTC.
export function toLocalDateTime(date: Date): string {
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

// Reads the numbers out of the string instead of using new Date(string),
// so the result is local time on every JavaScript engine.
export function parseLocalDateTime(value: string): Date {
  const [year, month, day, hours = 0, minutes = 0, seconds = 0] = value.split(/[-T:.]/).map(Number);
  return new Date(year, month - 1, day, hours, minutes, seconds);
}

function formatDate(date: Date): string {
  return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

// e.g. "Oct 30, 2026, 10:00 AM – 11:30 AM" or "Oct 30, 2026, all day".
export function formatTimeRange(startTime: string, endTime: string, allDay: boolean): string {
  const start = parseLocalDateTime(startTime);
  const end = parseLocalDateTime(endTime);

  if (allDay) {
    // The end of an all-day event is exclusive: an event only on Oct 30 ends on Oct 31 at 00:00.
    const lastDay = new Date(end.getTime() - 1);
    if (start.toDateString() === lastDay.toDateString()) {
      return `${formatDate(start)}, all day`;
    }
    return `${formatDate(start)} – ${formatDate(lastDay)}, all day`;
  }

  if (start.toDateString() === end.toDateString()) {
    return `${formatDate(start)}, ${formatTime(start)} – ${formatTime(end)}`;
  }
  return `${formatDate(start)}, ${formatTime(start)} – ${formatDate(end)}, ${formatTime(end)}`;
}
