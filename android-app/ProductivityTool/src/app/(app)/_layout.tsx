import { Stack } from "expo-router";
import { useEffect } from "react";
import { configureNotificationHandler, setupNotificationsAsync } from "@/lib/pomodoroNotifications";
import { logExpoPushTokenAsync } from "@/lib/pushNotifications";

configureNotificationHandler();

// Every screen in the (app) folder is only available to a logged in user.
export default function AppLayout() {
  useEffect(() => {
    setupNotificationsAsync();
    logExpoPushTokenAsync();
  }, []);

  return <Stack />;
}
