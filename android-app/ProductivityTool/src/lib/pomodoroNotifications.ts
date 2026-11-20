import * as Notifications from "expo-notifications";
import { AndroidImportance, AndroidNotificationVisibility } from "expo-notifications";
import type { PomodoroKind } from "@/lib/pomodoroTimer";

// Channel settings (sound, importance) are fixed once the channel exists on a device.
// A different sound needs a new channel id.
export const POMODORO_CHANNEL_ID = "pomodoro";

// Shows the notification with sound also while the app is open. Must run before any notification arrives.
// Data-only push notifications (no title and no body) are not shown, they only run the background task.
export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const { title, body } = notification.request.content;
      const isVisible = Boolean(title || body);
      return {
        shouldShowBanner: isVisible,
        shouldShowList: isVisible,
        shouldPlaySound: isVisible,
        shouldSetBadge: false,
      };
    },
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

// A trigger time in the past is dropped without firing, so the end time is kept at least this far ahead.
const MIN_DELAY_MS = 1000;

// Schedules the notification for endAt (epoch ms).
// Returns the id of the scheduled notification, or null when it could not be scheduled.
export async function scheduleEndNotificationAsync(kind: PomodoroKind, endAt: number): Promise<string | null> {
  const content =
    kind === "FOCUS"
      ? { title: "Focus session finished", body: "Time for a break." }
      : { title: "Break finished", body: "Ready for the next focus session?" };

  // The channel has to exist before a notification is scheduled on it.
  await setupNotificationsAsync();
  try {
    return await Notifications.scheduleNotificationAsync({
      content: { ...content, sound: true, data: { kind } },
      // "alarmClock" is delivered on time even in battery saving mode. It needs the exact alarm permission,
      // without it Android delivers the notification at an approximate time.
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: Math.max(endAt, Date.now() + MIN_DELAY_MS),
        delivery: "alarmClock",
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

// True when the notification has not fired yet and was not cancelled.
export async function isEndNotificationScheduledAsync(id: string | null): Promise<boolean> {
  if (id === null) {
    return false;
  }
  try {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    return scheduled.some((request) => request.identifier === id);
  } catch {
    return false;
  }
}
