import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";
import type { PomodoroKind, PomodoroTimer } from "@/lib/pomodoroTimer";
import type { PomodoroDto } from "@/lib/types";

const POMODORO_URL = `${API_URL}/core-service/pomodoro`;

export type GetPomodoroResult =
  | { ok: true; timer: PomodoroTimer | null }
  | { ok: false; message: string };

// Result of start / pause / resume / acknowledge / reset. conflict is true when the server rejected the action
// because the timer is in a different state (e.g. it was changed on the website), so the phone should read it again.
export type PomodoroActionResult =
  | { ok: true; timer: PomodoroTimer }
  | { ok: false; message: string; conflict: boolean };

// POST /core-service/pomodoro with { "duration_minutes": 25, "kind": "FOCUS" }, returns PomodoroDto.
// 409 when a session is still running.
export function startPomodoroOnServer(kind: PomodoroKind, minutes: number): Promise<PomodoroActionResult> {
  return sendAction("", "start", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ duration_minutes: minutes, kind }),
  });
}

// POST /core-service/pomodoro/pause, the server stores the time left. 409 when no session is running.
export function pausePomodoroOnServer(): Promise<PomodoroActionResult> {
  return sendAction("/pause", "pause", { method: "POST" });
}

// POST /core-service/pomodoro/resume, the server sets a new end time. 409 when no session is paused.
export function resumePomodoroOnServer(): Promise<PomodoroActionResult> {
  return sendAction("/resume", "resume", { method: "POST" });
}

// POST /core-service/pomodoro/acknowledge, "Done" after a finished session. Stops the alarm on the website too.
// 409 when the session has not finished yet.
export function acknowledgePomodoroOnServer(): Promise<PomodoroActionResult> {
  return sendAction("/acknowledge", "finish", { method: "POST" });
}

// POST /core-service/pomodoro/reset, cancels a running or paused session on every device.
export function resetPomodoroOnServer(): Promise<PomodoroActionResult> {
  return sendAction("/reset", "reset", { method: "POST" });
}

async function sendAction(path: string, actionName: string, init: RequestInit): Promise<PomodoroActionResult> {
  let response: Response;
  try {
    response = await fetchApi(POMODORO_URL + path, init);
  } catch {
    return { ok: false, message: `Could not ${actionName} the timer. Is the server running?`, conflict: false };
  }

  if (response.ok) {
    let timer: PomodoroTimer | null = null;
    try {
      timer = toPomodoroTimer(await response.json());
    } catch {
      // Not JSON, handled below.
    }
    if (timer === null) {
      return { ok: false, message: "The server sent a timer that could not be read.", conflict: false };
    }
    return { ok: true, timer };
  }

  if (response.status === 409) {
    const reason = await readErrorMessage(response, "The timer was changed on another device.");
    return { ok: false, message: `Could not ${actionName} the timer: ${reason}`, conflict: true };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again.", conflict: false };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The request was rejected.");
    return { ok: false, message: `Could not ${actionName} the timer: ${reason}`, conflict: false };
  }

  return { ok: false, message: `Could not ${actionName} the timer. Please try again later.`, conflict: false };
}

// GET /core-service/pomodoro returns 200 with the PomodoroDto of the logged in user,
// or 204 when the user has never started a timer.
export async function getPomodoro(): Promise<GetPomodoroResult> {
  let response: Response;
  try {
    response = await fetchApi(POMODORO_URL);
  } catch {
    return { ok: false, message: "Could not load the timer from the server. Is the server running?" };
  }

  if (response.status === 204) {
    return { ok: true, timer: null };
  }

  if (response.ok) {
    let timer: PomodoroTimer | null = null;
    try {
      timer = toPomodoroTimer(await response.json());
    } catch {
      // Not JSON, handled below like any other unexpected answer.
    }
    if (timer === null) {
      return { ok: false, message: "The server sent a timer that could not be read." };
    }
    return { ok: true, timer };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "User not found." };
  }

  return { ok: false, message: "Could not load the timer from the server. Please try again later." };
}

// Converts the backend DTO into the timer used on the phone. endAt is kept only while RUNNING and
// remainingMs only while PAUSED, as in the rest of the app (the backend keeps expires_at after an acknowledge).
// Returns null when the DTO does not describe a valid timer.
function toPomodoroTimer(dto: PomodoroDto): PomodoroTimer | null {
  if (dto.kind !== "FOCUS" && dto.kind !== "BREAK") {
    return null;
  }

  if (dto.status === "RUNNING") {
    const endAt = dto.expires_at === null ? NaN : Date.parse(dto.expires_at);
    if (Number.isNaN(endAt)) {
      return null;
    }
    return { kind: dto.kind, status: "RUNNING", endAt, remainingMs: null };
  }

  if (dto.status === "PAUSED") {
    return { kind: dto.kind, status: "PAUSED", endAt: null, remainingMs: dto.remaining_ms ?? 0 };
  }

  if (dto.status === "ACKNOWLEDGED") {
    return { kind: dto.kind, status: "ACKNOWLEDGED", endAt: null, remainingMs: null };
  }

  return null;
}
