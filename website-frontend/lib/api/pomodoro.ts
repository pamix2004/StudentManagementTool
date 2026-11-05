import { unstable_rethrow } from "next/navigation";
import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import type { PomodoroDto } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type StartPomodoroResult =
  | { ok: true; pomodoro: PomodoroDto }
  | { ok: false; message: string };

// Starts a new focus session. The backend decides when it ends.
// POST /core-service/pomodoro with { "duration_minutes": 25 }, returns { "expires_at": "..." }.
export async function startPomodoro(durationMinutes: number): Promise<StartPomodoroResult> {
  let response: Response;
  try {
    // fetchApi already redirects on 401 and shows the forbidden page on 403.
    response = await fetchApi(`${API_URL}/core-service/pomodoro`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ duration_minutes: durationMinutes }),
    });
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not start the Pomodoro timer. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, pomodoro: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "User not found." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The session length was rejected.");
    return { ok: false, message: `Could not start the Pomodoro timer: ${reason}` };
  }

  return { ok: false, message: `Could not start the Pomodoro timer (status ${response.status}).` };
}
