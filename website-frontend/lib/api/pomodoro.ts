import { unstable_rethrow } from "next/navigation";
import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import type { PomodoroDto, PomodoroTimerKind } from "@/lib/types";
import { isSessionActive } from "@/lib/pomodoroSession";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type GetPomodoroResult =
  | { ok: true; pomodoro: PomodoroDto | null }
  | { ok: false; message: string };

// Result of start / pause / resume / acknowledge / reset. conflict is true when the backend rejected the action
// because the timer was in a different state (e.g. changed on another device), so the page should reload it.
export type PomodoroActionResult =
  | { ok: true; pomodoro: PomodoroDto }
  | { ok: false; message: string; conflict: boolean };

// Returns the user's current session, or null when there is none (never started, finished or acknowledged).
// GET /core-service/pomodoro, returns 200 with PomodoroDto or 204 if the user has no timer yet.
export async function getPomodoro(): Promise<GetPomodoroResult> {
  let response: Response;
  try {
    // fetchApi already redirects on 401 and shows the forbidden page on 403.
    response = await fetchApi(`${API_URL}/core-service/pomodoro`);
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not load the Pomodoro timer. Is the server running?" };
  }

  if (response.status === 204) {
    return { ok: true, pomodoro: null };
  }

  if (response.ok) {
    const pomodoro: PomodoroDto = await response.json();
    if (isSessionActive(pomodoro)) {
      return { ok: true, pomodoro: pomodoro };
    }
    return { ok: true, pomodoro: null };
  }

  if (response.status === 404) {
    return { ok: false, message: "User not found." };
  }

  return { ok: false, message: "Could not load the Pomodoro timer. Please try again later." };
}

// Shared by start / pause / resume, they all return PomodoroDto and the same kinds of errors.
async function readActionResponse(response: Response, actionName: string): Promise<PomodoroActionResult> {
  if (response.ok) {
    return { ok: true, pomodoro: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "User not found.", conflict: false };
  }

  if (response.status === 409) {
    const reason = await readErrorMessage(response, "The timer has changed in the meantime.");
    return { ok: false, message: `Could not ${actionName} the Pomodoro timer: ${reason}`, conflict: true };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The request was rejected.");
    return { ok: false, message: `Could not ${actionName} the Pomodoro timer: ${reason}`, conflict: false };
  }

  return { ok: false, message: `Could not ${actionName} the Pomodoro timer (status ${response.status}).`, conflict: false };
}

// Sends a POST without a body to /core-service/pomodoro/pause, /resume, /acknowledge or /reset.
async function postPomodoroAction(path: string, actionName: string): Promise<PomodoroActionResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/pomodoro/${path}`, { method: "POST" });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: `Could not ${actionName} the Pomodoro timer. Is the server running?`, conflict: false };
  }
  return readActionResponse(response, actionName);
}

// Starts a new focus session or break from the beginning. The backend decides when it ends.
// POST /core-service/pomodoro with { "duration_minutes": 25, "kind": "FOCUS" }, returns PomodoroDto.
// 409 if a session is still running. A paused session is discarded by the backend.
export async function startPomodoro(kind: PomodoroTimerKind, durationMinutes: number): Promise<PomodoroActionResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/pomodoro`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ duration_minutes: durationMinutes, kind: kind }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not start the Pomodoro timer. Is the server running?", conflict: false };
  }
  return readActionResponse(response, "start");
}

// Pauses the running session, the backend stores the time left in remaining_ms.
// POST /core-service/pomodoro/pause, returns PomodoroDto. 409 if no session is running.
export async function pausePomodoro(): Promise<PomodoroActionResult> {
  return postPomodoroAction("pause", "pause");
}

// Continues the paused session with the stored remaining_ms, the backend sets a new end time.
// POST /core-service/pomodoro/resume, returns PomodoroDto. 409 if no session is paused.
export async function resumePomodoro(): Promise<PomodoroActionResult> {
  return postPomodoroAction("resume", "resume");
}

// Marks the finished session as acknowledged (the alarm was stopped), so every other device stops its alarm too.
// POST /core-service/pomodoro/acknowledge, returns PomodoroDto with status ACKNOWLEDGED.
// 409 if the session has not finished yet. Calling it on an already acknowledged session is fine.
export async function acknowledgePomodoro(): Promise<PomodoroActionResult> {
  return postPomodoroAction("acknowledge", "stop the alarm of");
}

// Cancels the running or paused session on every device (the Android app and other tabs go back to their start form).
// POST /core-service/pomodoro/reset, returns PomodoroDto with status ACKNOWLEDGED and expires_at null.
// Calling it on an already cancelled or acknowledged session is fine, 409 only if the user never started a timer.
export async function resetPomodoro(): Promise<PomodoroActionResult> {
  return postPomodoroAction("reset", "reset");
}
