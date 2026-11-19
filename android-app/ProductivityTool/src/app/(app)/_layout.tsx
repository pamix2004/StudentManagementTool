import { Stack } from "expo-router";
import { useEffect } from "react";
import { configureNotificationHandler, setupNotificationsAsync } from "@/lib/pomodoroNotifications";

configureNotificationHandler();

// Every screen in the (app) folder is only available to a logged in user.
export default function AppLayout() {
  useEffect(() => {
    setupNotificationsAsync();
  }, []);

  return <Stack />;
}
