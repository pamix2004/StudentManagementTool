import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";
import {
  acknowledgePomodoroOnServer,
  getPomodoro,
  pausePomodoroOnServer,
  resetPomodoroOnServer,
  resumePomodoroOnServer,
  startPomodoroOnServer,
  type PomodoroActionResult,
} from "@/lib/api/pomodoro";
import {
  isEndNotificationScheduledAsync,
  removeEndNotificationAsync,
  scheduleEndNotificationAsync,
} from "@/lib/pomodoroNotifications";
import { getPhase, isPomodoroTimer, isSameTimer, type PomodoroKind, type PomodoroTimer } from "@/lib/pomodoroTimer";

// The server is the source of truth: every action is sent to it first and the phone shows the timer it answers with.
// The website and the phone both send their actions to the server, so the device the user acted on last wins,
// and the server tells the other devices (live updates on the website, a data-only push on the phone).

export type PomodoroState = {
  // True until the saved timer has been read.
  isLoading: boolean;
  // True while the timer is read from the server or an action is sent to it.
  isBusy: boolean;
  timer: PomodoroTimer | null;
  // The scheduled end notification, so it can be cancelled.
  notificationId: string | null;
  // Set when the last read from the server failed, the timer saved on the phone is shown instead.
  syncError: string | null;
  // Set when the last action was rejected or the server could not be reached.
  actionError: string | null;
};

const STORAGE_KEY = "pomodoro_timer";

let state: PomodoroState = {
  isLoading: true,
  isBusy: false,
  timer: null,
  notificationId: null,
  syncError: null,
  actionError: null,
};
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

let loadPromise: Promise<void> | null = null;

// Reads the timer saved before the app was closed. Safe to call more than once, also at the same time
// (e.g. the app layout and the Pomodoro page), every caller waits for the same read.
export function loadPomodoro(): Promise<void> {
  loadPromise ??= readSavedTimer();
  return loadPromise;
}

async function readSavedTimer() {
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
  setState({ ...state, isLoading: false, isBusy: false, timer, notificationId });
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

// Shows the timer from the server and saves it on the phone. The end notification is kept when it is still
// the same session, otherwise it is cancelled, and a new one is scheduled only while the session is running.
async function applyServerTimer(timer: PomodoroTimer | null) {
  const previousId = state.notificationId;
  const isRunning = timer !== null && getPhase(timer, Date.now()) === "RUNNING";

  // A running session also needs its notification to still be scheduled, it could have been cleared by the system.
  const isUnchanged =
    isSameTimer(state.timer, timer) && (!isRunning || (await isEndNotificationScheduledAsync(previousId)));
  const notificationId = isUnchanged ? previousId : await replaceEndNotificationAsync(previousId, timer);

  setState({ ...state, timer, notificationId, syncError: null });
  await save(timer, notificationId);
}

// Set when a sync was asked for while another request was running (e.g. a push arrived during an action),
// the sync then runs right after it, so a change made on another device in the meantime is not missed.
let isSyncRequested = false;

async function finishRequest() {
  setState({ ...state, isBusy: false });
  if (isSyncRequested) {
    isSyncRequested = false;
    await syncPomodoroWithServer();
  }
}

/**
 * Reads the timer from the server and replaces the one on the phone. Runs when the app opens or comes back
 * to the foreground, when the Pomodoro page opens, and when the server sends a "pomodoro-sync" push.
 * When the server cannot be reached the timer on the phone is kept as it is.
 */
export async function syncPomodoroWithServer() {
  if (state.isLoading) {
    return;
  }
  if (state.isBusy) {
    isSyncRequested = true;
    return;
  }
  setState({ ...state, isBusy: true });

  const result = await getPomodoro();
  if (result.ok) {
    await applyServerTimer(result.timer);
  } else {
    setState({ ...state, syncError: result.message });
  }
  await finishRequest();
}

// Runs one action at a time, so a fast double tap cannot send two requests.
// When the server says the timer was changed elsewhere, the phone reads the current timer from it.
async function runAction(sendToServer: () => Promise<PomodoroActionResult>) {
  if (state.isLoading || state.isBusy) {
    return;
  }
  setState({ ...state, isBusy: true, actionError: null });

  const result = await sendToServer();
  if (result.ok) {
    await applyServerTimer(result.timer);
  } else {
    setState({ ...state, actionError: result.message });
    if (result.conflict) {
      isSyncRequested = true;
    }
  }
  await finishRequest();
}

export function startPomodoro(kind: PomodoroKind, minutes: number) {
  return runAction(() => startPomodoroOnServer(kind, minutes));
}

export function pausePomodoro() {
  return runAction(pausePomodoroOnServer);
}

export function resumePomodoro() {
  return runAction(resumePomodoroOnServer);
}

// "Done" after a finished session.
export function acknowledgePomodoro() {
  return runAction(acknowledgePomodoroOnServer);
}

// "Reset" while running or paused.
export function resetPomodoro() {
  return runAction(resetPomodoroOnServer);
}

export function clearPomodoroActionError() {
  if (state.actionError !== null) {
    setState({ ...state, actionError: null });
  }
}
