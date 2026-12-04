"use server";

import {
  acknowledgePomodoro,
  getPomodoro,
  pausePomodoro,
  resetPomodoro,
  resumePomodoro,
  startPomodoro,
  type GetPomodoroResult,
  type PomodoroActionResult,
} from "@/lib/api/pomodoro";
import type { PomodoroTimerKind } from "@/lib/types";

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
export async function getPomodoroAction(): Promise<GetPomodoroResult> {
  return getPomodoro();
}

export async function startPomodoroAction(kind: PomodoroTimerKind, durationMinutes: number): Promise<PomodoroActionResult> {
  return startPomodoro(kind, durationMinutes);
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

export async function resetPomodoroAction(): Promise<PomodoroActionResult> {
  return resetPomodoro();
}
