import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { registerPushToken, unregisterPushToken } from "@/lib/api/pushTokens";
import { setupNotificationsAsync } from "@/lib/pomodoroNotifications";

// Returns the Expo push token of this device, or null when push is not available
// (no permission, no Firebase config in the build, or no network).
// devicePushToken is passed by the token listener, so Expo does not have to ask the system for it again.
export async function getExpoPushTokenAsync(devicePushToken?: Notifications.DevicePushToken): Promise<string | null> {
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

    const token = await Notifications.getExpoPushTokenAsync({ projectId, devicePushToken });
    return token.data;
  } catch (error) {
    console.warn("Push token: could not get token", error);
    return null;
  }
}

// The last token this device got, so logout can remove it without asking Expo again.
let currentExpoPushToken: string | null = null;

// The registration that is still running, logout waits for it so the token is not stored again after it was removed.
let registrationInProgress: Promise<void> | null = null;

// Sends the Expo push token of this device to core-service, so this phone gets the sync pushes of the logged in user.
// Called on every app start while logged in and when the system changes the token. Failing is not an error:
// the next app start tries again.
export function registerPushTokenWithServerAsync(devicePushToken?: Notifications.DevicePushToken): Promise<void> {
  const registration = registerNow(devicePushToken);
  registrationInProgress = registration;
  return registration.finally(() => {
    if (registrationInProgress === registration) {
      registrationInProgress = null;
    }
  });
}

async function registerNow(devicePushToken?: Notifications.DevicePushToken): Promise<void> {
  const token = await getExpoPushTokenAsync(devicePushToken);
  if (token === null) {
    return;
  }
  currentExpoPushToken = token;

  const saved = await registerPushToken(token);
  if (saved) {
    console.log("Expo push token registered:", token);
  }
}

// How long logout waits for the server, so a server that is down does not keep the user from logging out.
const UNREGISTER_TIMEOUT_MS = 5000;

// Removes the push token of this device from core-service. Must run before the session is cleared,
// because the request needs the access token. Never throws and gives up after UNREGISTER_TIMEOUT_MS.
// When it fails the row stays, and is moved to the next user who logs in on this phone.
export async function unregisterPushTokenFromServerAsync(): Promise<void> {
  const unregister = async () => {
    if (registrationInProgress !== null) {
      await registrationInProgress;
    }
    const token = currentExpoPushToken ?? (await getExpoPushTokenAsync());
    if (token === null) {
      return;
    }
    await unregisterPushToken(token);
  };

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timeoutId = setTimeout(resolve, UNREGISTER_TIMEOUT_MS);
  });

  try {
    await Promise.race([unregister(), timeout]);
  } catch (error) {
    console.warn("Push token: could not unregister", error);
  } finally {
    clearTimeout(timeoutId);
  }
}
