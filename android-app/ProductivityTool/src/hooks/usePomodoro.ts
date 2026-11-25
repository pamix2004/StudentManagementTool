import { useEffect, useState } from "react";
import { AppState } from "react-native";
import { areNotificationsAllowedAsync } from "@/lib/pomodoroNotifications";
import {
  acknowledgePomodoro,
  clearPomodoroActionError,
  loadPomodoro,
  pausePomodoro,
  resetPomodoro,
  resumePomodoro,
  startPomodoro,
  syncPomodoroWithServer,
  usePomodoroState,
} from "@/lib/pomodoroStore";
import { getPhase, getRemainingMs } from "@/lib/pomodoroTimer";

// The countdown is computed from the stored end time, the interval only refreshes the display.
export function usePomodoro() {
  const { isLoading, isBusy, timer, syncError, actionError } = usePomodoroState();
  const [now, setNow] = useState(Date.now);
  const [notificationsAllowed, setNotificationsAllowed] = useState(true);

  const phase = getPhase(timer, now);
  const remainingMs = getRemainingMs(timer, now);

  // Every time the page opens: the saved timer is shown first, then replaced by the timer from the server.
  // The app layout also syncs when the app opens or comes back, this keeps the page fresh when it is opened later.
  useEffect(() => {
    loadPomodoro().then(syncPomodoroWithServer);
  }, []);

  useEffect(() => {
    if (phase !== "RUNNING") {
      return;
    }
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [phase]);

  // JS is paused in the background, so the time and the permission are read again when the app comes back.
  useEffect(() => {
    function refresh() {
      setNow(Date.now());
      areNotificationsAllowedAsync().then(setNotificationsAllowed);
    }
    areNotificationsAllowedAsync().then(setNotificationsAllowed);
    const subscription = AppState.addEventListener("change", (appState) => {
      if (appState === "active") {
        refresh();
      }
    });
    return () => subscription.remove();
  }, []);

  // `now` is not refreshed while paused or idle, so every action refreshes it first.
  function withFreshTime(action: () => Promise<void>) {
    setNow(Date.now());
    return action();
  }

  return {
    isLoading,
    isBusy,
    timer,
    phase,
    remainingMs,
    notificationsAllowed,
    syncError,
    actionError,
    clearActionError: clearPomodoroActionError,
    start: (...args: Parameters<typeof startPomodoro>) => withFreshTime(() => startPomodoro(...args)),
    pause: () => withFreshTime(pausePomodoro),
    resume: () => withFreshTime(resumePomodoro),
    acknowledge: () => withFreshTime(acknowledgePomodoro),
    reset: () => withFreshTime(resetPomodoro),
  };
}
