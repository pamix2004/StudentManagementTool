import type { PomodoroDto } from "@/lib/types";

// Helpers used on the server (lib/api/pomodoro.ts) and in the browser (PomodoroTimer),
// so this file must not import anything server-only like next/headers.

// The backend has no "idle" status: a RUNNING timer whose end time has passed is finished.
// Returns false for such a timer and for an ACKNOWLEDGED one, so the page shows the start form.
export function isSessionActive(pomodoro: PomodoroDto): boolean {
  if (pomodoro.status === "PAUSED") {
    return true;
  }
  if (pomodoro.status === "RUNNING" && pomodoro.expires_at !== null) {
    return new Date(pomodoro.expires_at).getTime() > Date.now();
  }
  return false;
}

// Compares two times sent by the backend as moments, not as text. null means "not set".
export function isSameTime(first: string | null, second: string | null): boolean {
  if (first === null || second === null) {
    return first === second;
  }
  return new Date(first).getTime() === new Date(second).getTime();
}

// True when both describe the same timer state, e.g. an update from the backend that this tab already shows.
export function isSamePomodoro(first: PomodoroDto | null, second: PomodoroDto | null): boolean {
  if (first === null || second === null) {
    return first === second;
  }
  if (first.status !== second.status) {
    return false;
  }
  if (first.remaining_ms !== second.remaining_ms) {
    return false;
  }
  return isSameTime(first.expires_at, second.expires_at);
}
