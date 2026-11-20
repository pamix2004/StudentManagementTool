// Pure timer logic: no React, no Expo, no storage. Every function takes `now` and returns a new value.
// Names follow the backend PomodoroDto (kind, status, expires_at -> endAt, remaining_ms -> remainingMs).

export type PomodoroKind = "FOCUS" | "BREAK";
export type PomodoroStatus = "RUNNING" | "PAUSED" | "ACKNOWLEDGED";

export type PomodoroTimer = {
  kind: PomodoroKind;
  status: PomodoroStatus;
  // Epoch milliseconds, set only while RUNNING.
  endAt: number | null;
  // Set only while PAUSED.
  remainingMs: number | null;
};

// What the screen shows. FINISHED is a RUNNING timer whose end time has passed, like on the backend.
export type PomodoroPhase = "IDLE" | "RUNNING" | "PAUSED" | "FINISHED";

export const MIN_FOCUS_MINUTES = 1;
export const MAX_FOCUS_MINUTES = 60;
export const DEFAULT_FOCUS_MINUTES = 25;
export const BREAK_MINUTES = 5;

const MS_PER_MINUTE = 60 * 1000;

export function getPhase(timer: PomodoroTimer | null, now: number): PomodoroPhase {
  if (timer === null || timer.status === "ACKNOWLEDGED") {
    return "IDLE";
  }
  if (timer.status === "PAUSED") {
    return "PAUSED";
  }
  return timer.endAt !== null && timer.endAt > now ? "RUNNING" : "FINISHED";
}

export function getRemainingMs(timer: PomodoroTimer | null, now: number): number {
  if (timer === null) {
    return 0;
  }
  if (timer.status === "PAUSED") {
    return timer.remainingMs ?? 0;
  }
  if (timer.status === "RUNNING" && timer.endAt !== null) {
    return Math.max(0, timer.endAt - now);
  }
  return 0;
}

export function startTimer(kind: PomodoroKind, minutes: number, now: number): PomodoroTimer {
  return { kind, status: "RUNNING", endAt: now + minutes * MS_PER_MINUTE, remainingMs: null };
}

export function pauseTimer(timer: PomodoroTimer, now: number): PomodoroTimer {
  return { ...timer, status: "PAUSED", endAt: null, remainingMs: getRemainingMs(timer, now) };
}

export function resumeTimer(timer: PomodoroTimer, now: number): PomodoroTimer {
  return { ...timer, status: "RUNNING", endAt: now + (timer.remainingMs ?? 0), remainingMs: null };
}

// Used both for reset and for confirming a finished session.
export function acknowledgeTimer(timer: PomodoroTimer): PomodoroTimer {
  return { ...timer, status: "ACKNOWLEDGED", endAt: null, remainingMs: null };
}

// True when both describe the same session state, e.g. the timer from the server that this phone already has.
export function isSameTimer(first: PomodoroTimer | null, second: PomodoroTimer | null): boolean {
  if (first === null || second === null) {
    return first === second;
  }
  return (
    first.kind === second.kind &&
    first.status === second.status &&
    first.endAt === second.endAt &&
    first.remainingMs === second.remainingMs
  );
}

export function nextKind(kind: PomodoroKind): PomodoroKind {
  return kind === "FOCUS" ? "BREAK" : "FOCUS";
}

// mm:ss, rounded up so the display shows 00:00 only when the time is really over.
export function formatRemaining(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
}

// Returns an error message, or null when the text is a whole number of minutes within the limits.
export function validateFocusMinutes(text: string): string | null {
  if (text.trim() === "") {
    return "Enter how many minutes the session should last.";
  }
  const minutes = Number(text);
  if (!Number.isInteger(minutes)) {
    return "The session length must be a whole number of minutes.";
  }
  if (minutes < MIN_FOCUS_MINUTES || minutes > MAX_FOCUS_MINUTES) {
    return `The session length must be between ${MIN_FOCUS_MINUTES} and ${MAX_FOCUS_MINUTES} minutes.`;
  }
  return null;
}

export function isPomodoroTimer(value: unknown): value is PomodoroTimer {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const timer = value as Record<string, unknown>;
  return (
    (timer.kind === "FOCUS" || timer.kind === "BREAK") &&
    (timer.status === "RUNNING" || timer.status === "PAUSED" || timer.status === "ACKNOWLEDGED") &&
    (timer.endAt === null || typeof timer.endAt === "number") &&
    (timer.remainingMs === null || typeof timer.remainingMs === "number")
  );
}
