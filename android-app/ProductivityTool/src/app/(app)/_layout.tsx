import * as Notifications from "expo-notifications";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { AppState } from "react-native";
import { loadPomodoro, syncPomodoroWithServer } from "@/lib/pomodoroStore";
import { configureNotificationHandler, setupNotificationsAsync } from "@/lib/pomodoroNotifications";
import { registerPushTokenWithServerAsync } from "@/lib/pushNotifications";

configureNotificationHandler();

function syncPomodoro() {
  loadPomodoro().then(syncPomodoroWithServer);
}

// Every screen in the (app) folder is only available to a logged in user.
export default function AppLayout() {
  // This layout is mounted after every login and on every app start of a logged in user, so the token is registered
  // for the current user each time. The listener re-registers when the system replaces the token while the app runs.
  useEffect(() => {
    setupNotificationsAsync();
    registerPushTokenWithServerAsync();
    const subscription = Notifications.addPushTokenListener((devicePushToken) => {
      registerPushTokenWithServerAsync(devicePushToken);
    });
    return () => subscription.remove();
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
