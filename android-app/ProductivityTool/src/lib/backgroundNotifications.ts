import * as Notifications from "expo-notifications";
import * as TaskManager from "expo-task-manager";
import { handleDataNotification } from "@/lib/dataNotifications";

const BACKGROUND_NOTIFICATION_TASK = "background-notification-task";

// Runs for every push notification received, while the app is open, in the background, or closed.
// When the app is closed, Android starts the JS bundle without any screen just to run this task,
// so it must be defined in the module scope of a file loaded by index.ts, not inside a component.
TaskManager.defineTask<Notifications.NotificationTaskPayload>(BACKGROUND_NOTIFICATION_TASK, async ({ data }) => {
  // A tap on a notification action, not a received notification.
  if ("actionIdentifier" in data) {
    return;
  }
  const dataString = data.data.dataString;
  if (typeof dataString !== "string") {
    return;
  }
  try {
    await handleDataNotification(JSON.parse(dataString));
  } catch (error) {
    console.warn("Background notification task failed", error);
  }
});

Notifications.registerTaskAsync(BACKGROUND_NOTIFICATION_TASK).catch((error) => {
  console.warn("Could not register the background notification task", error);
});
