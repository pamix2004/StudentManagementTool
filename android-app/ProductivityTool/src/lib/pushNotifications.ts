import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { setupNotificationsAsync } from "@/lib/pomodoroNotifications";

// Returns the Expo push token of this device, or null when push is not available
// (no permission, no Firebase config in the build, or no network).
export async function getExpoPushTokenAsync(): Promise<string | null> {
  // The permission prompt and the notification channel are handled by the shared setup.
  await setupNotificationsAsync();

  try {
    const permissions = await Notifications.getPermissionsAsync();
    if (!permissions.granted) {
      console.warn("Push token: notification permission not granted");
      return null;
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    if (!projectId) {
      console.warn("Push token: EAS projectId missing in app.json");
      return null;
    }

    const token = await Notifications.getExpoPushTokenAsync({ projectId });
    return token.data;
  } catch (error) {
    console.warn("Push token: could not get token", error);
    return null;
  }
}

// Prints the token to the dev server terminal so it can be pasted into a push sending tool.
export async function logExpoPushTokenAsync() {
  const token = await getExpoPushTokenAsync();
  if (token) {
    console.log("Expo push token:", token);
  }
}
