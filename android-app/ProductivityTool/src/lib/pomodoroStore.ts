import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";
import { getPomodoro } from "@/lib/api/pomodoro";
import {
  isEndNotificationScheduledAsync,
  removeEndNotificationAsync,
  scheduleEndNotificationAsync,
} from "@/lib/pomodoroNotifications";
import {
  acknowledgeTimer,
  getPhase,
  isPomodoroTimer,
  isSameTimer,
  pauseTimer,
  resumeTimer,
  startTimer,
  type PomodoroKind,
  type PomodoroTimer,
} from "@/lib/pomodoroTimer";

export type PomodoroState = {
  // True until the saved timer has been read.
  isLoading: boolean;
  // True while the timer is read from the server or an action is scheduling or cancelling a notification.
  isBusy: boolean;
  timer: PomodoroTimer | null;
  // The scheduled end notification, so it can be cancelled.
  notificationId: string | null;
  // Set when the last read from the server failed, the timer saved on the phone is shown instead.
  syncError: string | null;
};

const STORAGE_KEY = "pomodoro_timer";

let state: PomodoroState = { isLoading: true, isBusy: false, timer: null, notificationId: null, syncError: null };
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
  setState({ isLoading: false, isBusy: false, timer, notificationId, syncError: null });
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

  const notificationId = await replaceEndNotificationAsync(previousId, timer);

  setState({ ...state, isBusy: false, timer, notificationId });
  await save(timer, notificationId);
}

// Cancels the previous end notification and schedules a new one when the timer is running.
// Returns the id of the new notification, or null when none was scheduled.
async function replaceEndNotificationAsync(previousId: string | null, timer: PomodoroTimer | null) {
  await removeEndNotificationAsync(previousId);
  if (timer === null || timer.endAt === null || getPhase(timer, Date.now()) !== "RUNNING") {
    return null;
  }
  return scheduleEndNotificationAsync(timer.kind, timer.endAt);
}

/**
 * Called when the Pomodoro page opens. The timer saved on the server replaces the one on the phone,
 * so a session started or paused on another device gets its alarm here too.
 * The end notification is kept when the server has the same session, otherwise it is cancelled,
 * and a new one is scheduled only while the session is running (not while paused or finished).
 * When the server cannot be reached the timer on the phone is kept as it is.
 */
export async function syncPomodoroWithServer() {
  if (state.isLoading || state.isBusy) {
    return;
  }
  setState({ ...state, isBusy: true });

  const result = await getPomodoro();
  if (!result.ok) {
    setState({ ...state, isBusy: false, syncError: result.message });
    return;
  }

  const timer = result.timer;
  const previousId = state.notificationId;
  const isRunning = timer !== null && getPhase(timer, Date.now()) === "RUNNING";

  // A running session also needs its notification to still be scheduled, it could have been cleared by the system.
  const isUnchanged =
    isSameTimer(state.timer, timer) && (!isRunning || (await isEndNotificationScheduledAsync(previousId)));
  const notificationId = isUnchanged ? previousId : await replaceEndNotificationAsync(previousId, timer);

  setState({ ...state, isBusy: false, timer, notificationId, syncError: null });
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
