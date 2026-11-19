import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";
import { removeEndNotificationAsync, scheduleEndNotificationAsync } from "@/lib/pomodoroNotifications";
import {
  acknowledgeTimer,
  getPhase,
  getRemainingMs,
  isPomodoroTimer,
  pauseTimer,
  resumeTimer,
  startTimer,
  type PomodoroKind,
  type PomodoroTimer,
} from "@/lib/pomodoroTimer";

export type PomodoroState = {
  // True until the saved timer has been read.
  isLoading: boolean;
  // True while an action is scheduling or cancelling a notification.
  isBusy: boolean;
  timer: PomodoroTimer | null;
  // The scheduled end notification, so it can be cancelled.
  notificationId: string | null;
};

const STORAGE_KEY = "pomodoro_timer";

let state: PomodoroState = { isLoading: true, isBusy: false, timer: null, notificationId: null };
const listeners = new Set<() => void>();

function setState(next: PomodoroState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getState(): PomodoroState {
  return state;
}

export function usePomodoroState(): PomodoroState {
  return useSyncExternalStore(subscribe, getState);
}

async function save(timer: PomodoroTimer | null, notificationId: string | null) {
  try {
    if (timer === null) {
      await SecureStore.deleteItemAsync(STORAGE_KEY);
    } else {
      await SecureStore.setItemAsync(STORAGE_KEY, JSON.stringify({ timer, notificationId }));
    }
  } catch {
    // The timer keeps running in memory, it just will not survive the app being closed.
  }
}

// Reads the timer saved before the app was closed. Safe to call more than once.
export async function loadPomodoro() {
  if (!state.isLoading) {
    return;
  }
  let timer: PomodoroTimer | null = null;
  let notificationId: string | null = null;
  try {
    const saved = await SecureStore.getItemAsync(STORAGE_KEY);
    if (saved !== null) {
      const parsed: unknown = JSON.parse(saved);
      if (typeof parsed === "object" && parsed !== null && "timer" in parsed && isPomodoroTimer(parsed.timer)) {
        timer = parsed.timer;
        if ("notificationId" in parsed && typeof parsed.notificationId === "string") {
          notificationId = parsed.notificationId;
        }
      }
    }
  } catch {
    // Unreadable data is treated as no timer.
  }
  setState({ isLoading: false, isBusy: false, timer, notificationId });
}

// Runs one action at a time, so a fast double tap cannot leave a notification scheduled for a paused timer.
async function runAction(createTimer: (current: PomodoroTimer | null) => PomodoroTimer | null) {
  if (state.isLoading || state.isBusy) {
    return;
  }
  const previousId = state.notificationId;
  const timer = createTimer(state.timer);
  if (timer === state.timer) {
    return;
  }
  setState({ ...state, isBusy: true, timer });

  await removeEndNotificationAsync(previousId);
  let notificationId: string | null = null;
  if (timer !== null && getPhase(timer, Date.now()) === "RUNNING") {
    notificationId = await scheduleEndNotificationAsync(timer.kind, getRemainingMs(timer, Date.now()));
  }

  setState({ ...state, isBusy: false, timer, notificationId });
  await save(timer, notificationId);
}

export function startPomodoro(kind: PomodoroKind, minutes: number) {
  return runAction(() => startTimer(kind, minutes, Date.now()));
}

export function pausePomodoro() {
  return runAction((current) =>
    current !== null && getPhase(current, Date.now()) === "RUNNING" ? pauseTimer(current, Date.now()) : current,
  );
}

export function resumePomodoro() {
  return runAction((current) => (current !== null && current.status === "PAUSED" ? resumeTimer(current, Date.now()) : current));
}

// Reset while running or paused, and "Done" after a finished session.
export function acknowledgePomodoro() {
  return runAction((current) => (current !== null ? acknowledgeTimer(current) : null));
}
