"use server";

import { startPomodoro, type StartPomodoroResult } from "@/lib/api/pomodoro";

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
export async function startPomodoroAction(durationMinutes: number): Promise<StartPomodoroResult> {
  return startPomodoro(durationMinutes);
}
