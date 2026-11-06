"use server";

import {
  acknowledgePomodoro,
  getPomodoro,
  pausePomodoro,
  resumePomodoro,
  startPomodoro,
  type GetPomodoroResult,
  type PomodoroActionResult,
} from "@/lib/api/pomodoro";

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
export async function getPomodoroAction(): Promise<GetPomodoroResult> {
  return getPomodoro();
}

export async function startPomodoroAction(durationMinutes: number): Promise<PomodoroActionResult> {
  return startPomodoro(durationMinutes);
}

export async function pausePomodoroAction(): Promise<PomodoroActionResult> {
  return pausePomodoro();
}

export async function resumePomodoroAction(): Promise<PomodoroActionResult> {
  return resumePomodoro();
}

export async function acknowledgePomodoroAction(): Promise<PomodoroActionResult> {
  return acknowledgePomodoro();
}
