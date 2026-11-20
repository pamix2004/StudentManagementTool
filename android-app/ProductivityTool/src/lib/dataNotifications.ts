import { loadPomodoro, syncPomodoroWithServer } from "@/lib/pomodoroStore";
import { getSession, loadSession } from "@/lib/session";

// Data-only push notifications carry { "type": "..." } and run code on the phone without showing anything.
// Each type maps to the action it triggers.
const handlers: Record<string, () => Promise<void>> = {
  "pomodoro-sync": () => loadPomodoro().then(syncPomodoroWithServer),
};

// Runs the handler for data.type. Data without a known type (e.g. the local Pomodoro alarm with { kind }) is ignored.
export async function handleDataNotification(data: unknown) {
  if (typeof data !== "object" || data === null || !("type" in data) || typeof data.type !== "string") {
    return;
  }
  const handler = handlers[data.type];
  if (!handler) {
    return;
  }

  // When the app was closed, the notification starts it without any screen, so the saved tokens are not read yet.
  if (getSession().isLoading) {
    await loadSession();
  }
  if (getSession().tokens === null) {
    return;
  }

  await handler();
}
