import { Stack } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";
import { loadPomodoro, syncPomodoroWithServer } from "@/lib/pomodoroStore";
import { configureNotificationHandler, setupNotificationsAsync } from "@/lib/pomodoroNotifications";
import { logExpoPushTokenAsync } from "@/lib/pushNotifications";

configureNotificationHandler();

function syncPomodoro() {
  loadPomodoro().then(syncPomodoroWithServer);
}

// Every screen in the (app) folder is only available to a logged in user.
export default function AppLayout() {
  useEffect(() => {
    setupNotificationsAsync();
    logExpoPushTokenAsync();
  }, []);

  // The Pomodoro timer is read from the server when the app opens and every time it comes back to the foreground,
  // so a session started or paused on the website is up to date (with its alarm scheduled) on any screen.
  useEffect(() => {
    syncPomodoro();
    const subscription = AppState.addEventListener("change", (appState) => {
      if (appState === "active") {
        syncPomodoro();
      }
    });
    return () => subscription.remove();
  }, []);

  return <Stack />;
}
