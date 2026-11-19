import * as Notifications from "expo-notifications";
import { AndroidImportance, AndroidNotificationVisibility } from "expo-notifications";
import type { PomodoroKind } from "@/lib/pomodoroTimer";

// Channel settings (sound, importance) are fixed once the channel exists on a device.
// A different sound needs a new channel id.
export const POMODORO_CHANNEL_ID = "pomodoro";

// Shows the notification with sound also while the app is open. Must run before any notification arrives.
export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

let setupPromise: Promise<void> | null = null;

// Runs the setup only once, later calls wait for the same result.
export function setupNotificationsAsync(): Promise<void> {
  setupPromise ??= createChannelAndAskPermission();
  return setupPromise;
}

// The channel is created first, Android 13+ does not show the permission prompt without one.
async function createChannelAndAskPermission() {
  try {
    await Notifications.setNotificationChannelAsync(POMODORO_CHANNEL_ID, {
      name: "Pomodoro timer",
      description: "Tells you when a focus session or a break ends.",
      importance: AndroidImportance.HIGH,
      // No sound key: the channel uses the phone's default notification sound.
      enableVibrate: true,
      vibrationPattern: [0, 250, 250, 250],
      lockscreenVisibility: AndroidNotificationVisibility.PUBLIC,
    });

    const current = await Notifications.getPermissionsAsync();
    if (!current.granted && current.canAskAgain) {
      await Notifications.requestPermissionsAsync();
    }
  } catch {
    // Not supported on this platform, the timer still works without notifications.
  }
}

export async function areNotificationsAllowedAsync(): Promise<boolean> {
  await setupNotificationsAsync();
  try {
    const permissions = await Notifications.getPermissionsAsync();
    return permissions.granted;
  } catch {
    return false;
  }
}

// Returns the id of the scheduled notification, or null when it could not be scheduled.
export async function scheduleEndNotificationAsync(kind: PomodoroKind, remainingMs: number): Promise<string | null> {
  const content =
    kind === "FOCUS"
      ? { title: "Focus session finished", body: "Time for a break." }
      : { title: "Break finished", body: "Ready for the next focus session?" };

  // The channel has to exist before a notification is scheduled on it.
  await setupNotificationsAsync();
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { ...content, sound: true, data: { kind } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(1, Math.ceil(remainingMs / 1000)),
        channelId: POMODORO_CHANNEL_ID,
      },
    });
  } catch {
    return null;
  }
}

// Cancels the notification if it has not fired yet and removes it from the tray if it has.
export async function removeEndNotificationAsync(id: string | null) {
  if (id === null) {
    return;
  }
  try {
    await Promise.all([
      Notifications.cancelScheduledNotificationAsync(id),
      Notifications.dismissNotificationAsync(id),
    ]);
  } catch {
    // Already gone.
  }
}
