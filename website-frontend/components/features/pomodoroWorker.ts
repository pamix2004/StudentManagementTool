// Runs in a Web Worker (a background thread started by PomodoroTimer), not on the page.
// Browsers slow down timers in hidden tabs, but much less inside a worker,
// so the alarm still goes off on time while the user is in another tab.
// A worker cannot play sound or change the page, so it only sends messages back to PomodoroTimer.

// Sent by the page: when the session ends, in milliseconds since 1970 (like Date.now()).
export type PomodoroWorkerRequest = {
  expiresAt: number;
};

// Sent back to the page: the remaining time every check, then "expired" once.
export type PomodoroWorkerMessage =
  | { type: "tick"; millisecondsLeft: number }
  | { type: "expired" };

// Checking more often than once a second keeps the displayed seconds from skipping a number.
const CHECK_INTERVAL_MS = 250;

let expiresAt = 0;
let intervalId: number | null = null;

function stopChecking(): void {
  if (intervalId !== null) {
    self.clearInterval(intervalId);
    intervalId = null;
  }
}

function checkExpiry(): void {
  const millisecondsLeft = expiresAt - Date.now();

  if (millisecondsLeft <= 0) {
    stopChecking();
    const message: PomodoroWorkerMessage = { type: "expired" };
    self.postMessage(message);
    return;
  }

  const message: PomodoroWorkerMessage = { type: "tick", millisecondsLeft: millisecondsLeft };
  self.postMessage(message);
}

// Inside a worker, "self" is the worker itself, so these listen to / send messages to the page.
self.addEventListener("message", function (event: MessageEvent<PomodoroWorkerRequest>) {
  // A new expiry time replaces the old one.
  stopChecking();
  expiresAt = event.data.expiresAt;
  intervalId = self.setInterval(checkExpiry, CHECK_INTERVAL_MS);
  checkExpiry();
});
