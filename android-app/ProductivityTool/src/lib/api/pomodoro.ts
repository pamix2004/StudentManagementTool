import { fetchApi } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";
import type { PomodoroTimer } from "@/lib/pomodoroTimer";
import type { PomodoroDto } from "@/lib/types";

const POMODORO_URL = `${API_URL}/core-service/pomodoro`;

export type GetPomodoroResult =
  | { ok: true; timer: PomodoroTimer | null }
  | { ok: false; message: string };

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
