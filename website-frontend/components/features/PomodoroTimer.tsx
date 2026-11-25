"use client";

// Client component: it runs a Web Worker, plays sound and listens to live updates, which only exist in the browser.

import { SubmitEvent, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  acknowledgePomodoroAction,
  getPomodoroAction,
  pausePomodoroAction,
  resumePomodoroAction,
  startPomodoroAction,
} from "@/app/pomodoro/actions";
import type { PomodoroActionResult } from "@/lib/api/pomodoro";
import { isSamePomodoro, isSameTime, isSessionActive } from "@/lib/pomodoroSession";
import type { PomodoroDto } from "@/lib/types";
import type { PomodoroWorkerMessage, PomodoroWorkerRequest } from "@/components/features/pomodoroWorker";

const ALARM_LENGTH_SECONDS = 60;
const ALARM_VOLUME = 0.2;
// Same limits as the backend, checked here too so the user gets the message without a request.
const MIN_DURATION_MINUTES = 1;
const MAX_DURATION_MINUTES = 60;
const DEFAULT_DURATION_MINUTES = "25";

const secondaryButtonClass =
  "rounded-md border border-peach bg-cream px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

function formatTime(millisecondsLeft: number): string {
  // Round up, so the timer shows 00:01 until the very end instead of 00:00 for a whole second.
  const totalSeconds = Math.ceil(millisecondsLeft / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
}

// The AudioContext is created once and reused, browsers limit how many a page can have.
function getAudioContext(audioContextRef: RefObject<AudioContext | null>): AudioContext {
  if (audioContextRef.current === null) {
    audioContextRef.current = new AudioContext();
  }
  return audioContextRef.current;
}

// One short beep. The volume fades in and out over 10 ms so the speaker does not click.
function scheduleBeep(volume: AudioParam, time: number): void {
  volume.setValueAtTime(0, time);
  volume.linearRampToValueAtTime(ALARM_VOLUME, time + 0.01);
  volume.setValueAtTime(ALARM_VOLUME, time + 0.14);
  volume.linearRampToValueAtTime(0, time + 0.15);
}

// Generates the alarm sound in the browser, so no audio file is needed.
// All beeps are scheduled up front on the audio clock, which keeps running in background tabs.
function playAlarm(audioContext: AudioContext): OscillatorNode {
  const oscillator = audioContext.createOscillator();
  oscillator.type = "sine";
  oscillator.frequency.value = 880;

  const gain = audioContext.createGain();
  gain.gain.value = 0;

  // Two short beeps every second.
  const startTime = audioContext.currentTime;
  for (let second = 0; second < ALARM_LENGTH_SECONDS; second++) {
    scheduleBeep(gain.gain, startTime + second);
    scheduleBeep(gain.gain, startTime + second + 0.3);
  }

  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(startTime);
  oscillator.stop(startTime + ALARM_LENGTH_SECONDS);
  return oscillator;
}

// Returns an error message, or null if the typed length is a whole number of minutes within the limits.
function validateDuration(minutesText: string): string | null {
  if (minutesText.trim() === "") {
    return "Enter how many minutes the session should last.";
  }
  const minutes = Number(minutesText);
  if (!Number.isInteger(minutes)) {
    return "The session length must be a whole number of minutes.";
  }
  if (minutes < MIN_DURATION_MINUTES || minutes > MAX_DURATION_MINUTES) {
    return `The session length must be between ${MIN_DURATION_MINUTES} and ${MAX_DURATION_MINUTES} minutes.`;
  }
  return null;
}

function stopAlarmSound(oscillatorRef: RefObject<OscillatorNode | null>): void {
  if (oscillatorRef.current !== null) {
    oscillatorRef.current.stop();
    oscillatorRef.current.disconnect();
    oscillatorRef.current = null;
  }
}

type PomodoroTimerProps = {
  // The session loaded by the page, null when the user has no running or paused session.
  initialPomodoro: PomodoroDto | null;
};

export default function PomodoroTimer({ initialPomodoro }: PomodoroTimerProps) {
  // The minutes field is kept as text, so the user can clear it while typing.
  const [minutesText, setMinutesText] = useState(DEFAULT_DURATION_MINUTES);
  // True while a request to the backend is in progress, the buttons are disabled meanwhile.
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The timer as last returned by the backend, null when there is no running or paused session.
  const [pomodoro, setPomodoro] = useState<PomodoroDto | null>(initialPomodoro);
  // True after "Start over" on a paused session: the form is shown, but the paused session is kept.
  const [showForm, setShowForm] = useState(false);
  // null until the worker sends its first message: the time left depends on the browser's clock.
  const [millisecondsLeft, setMillisecondsLeft] = useState<number | null>(null);
  const [alarmRinging, setAlarmRinging] = useState(false);
  const [soundBlocked, setSoundBlocked] = useState(false);
  // True when the browser gave up on the live updates connection (e.g. logged out, backend down).
  const [liveUpdatesLost, setLiveUpdatesLost] = useState(false);
  // True when the backend closed this tab's live updates because too many tabs/devices of the user are open.
  const [liveUpdatesReplaced, setLiveUpdatesReplaced] = useState(false);

  // useRef keeps a value between renders without causing a re-render, like a field of a class.
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  // Copy of the pomodoro state for the live updates listener, which is created once and
  // would otherwise only ever see the state from the first render.
  const pomodoroRef = useRef<PomodoroDto | null>(initialPomodoro);

  useEffect(
    function () {
      pomodoroRef.current = pomodoro;
    },
    [pomodoro]
  );

  // End time of the running session, null while paused or when there is no session.
  let runningExpiresAt: string | null = null;
  if (pomodoro !== null && pomodoro.status === "RUNNING") {
    runningExpiresAt = pomodoro.expires_at;
  }

  // Runs whenever the session gets a new end time (start, resume) or stops running (pause),
  // because runningExpiresAt is in the dependency list.
  useEffect(
    function () {
      if (runningExpiresAt === null) {
        return;
      }
      const expiresAtMs = new Date(runningExpiresAt).getTime();

      // new URL(..., import.meta.url) is how Next.js finds the worker file and bundles it separately.
      const worker = new Worker(new URL("./pomodoroWorker.ts", import.meta.url));

      worker.addEventListener("message", function (event: MessageEvent<PomodoroWorkerMessage>) {
        const message = event.data;
        if (message.type === "tick") {
          setMillisecondsLeft(message.millisecondsLeft);
          return;
        }

        // message.type === "expired"
        setMillisecondsLeft(0);
        setAlarmRinging(true);

        const audioContext = getAudioContext(audioContextRef);
        const oscillator = playAlarm(audioContext);
        // "ended" fires when the 60 seconds of beeping are over or when the alarm is stopped.
        oscillator.addEventListener("ended", function () {
          setAlarmRinging(false);
        });
        oscillatorRef.current = oscillator;

        // Browsers keep sound paused until the user has clicked or pressed a key on the page.
        if (audioContext.state !== "running") {
          setSoundBlocked(true);
        }
      });

      const request: PomodoroWorkerRequest = { expiresAt: expiresAtMs };
      worker.postMessage(request);

      // Cleanup when the user leaves the page, pauses, or a new session starts: stop the worker and the sound.
      return function () {
        worker.terminate();
        stopAlarmSound(oscillatorRef);
      };
    },
    [runningExpiresAt]
  );

  // Any click or key press on the page allows sound. If the alarm is already waiting
  // because sound was blocked, resuming the AudioContext starts it right away.
  useEffect(function () {
    function unlockSound(): void {
      const audioContext = getAudioContext(audioContextRef);
      audioContext.resume();
      setSoundBlocked(false);
    }

    window.addEventListener("pointerdown", unlockSound);
    window.addEventListener("keydown", unlockSound);

    return function () {
      window.removeEventListener("pointerdown", unlockSound);
      window.removeEventListener("keydown", unlockSound);
      if (audioContextRef.current !== null) {
        audioContextRef.current.close();
        audioContextRef.current = null;
      }
    };
  }, []);

  // Live updates: the backend pushes every change of the timer made on any device (another tab, the Android app).
  // Runs once when the page opens. EventSource reconnects by itself when the connection drops,
  // and the backend sends the current timer on every (re)connect, so nothing missed in between is lost.
  useEffect(function () {
    const source = new EventSource("/api/pomodoro/events");

    source.addEventListener("pomodoro", function (event: MessageEvent<string>) {
      const newPomodoro: PomodoroDto = JSON.parse(event.data);
      const current = pomodoroRef.current;

      // The session was reset on another device (e.g. "Reset" in the Android app): ACKNOWLEDGED without an end time.
      // A tab showing a running or paused session goes back to the start form.
      if (newPomodoro.status === "ACKNOWLEDGED" && newPomodoro.expires_at === null) {
        if (current === null) {
          return;
        }
        // Clearing the session ends the worker effect above, and its cleanup stops the sound.
        setAlarmRinging(false);
        setSoundBlocked(false);
        setError(null);
        setShowForm(false);
        setMillisecondsLeft(null);
        setPomodoro(null);
        return;
      }

      if (newPomodoro.status === "ACKNOWLEDGED") {
        // The alarm was stopped on some device. Only a tab that still shows that same session reacts,
        // a tab showing the start form or a newer session ignores it.
        if (current === null || current.status !== "RUNNING") {
          return;
        }
        if (!isSameTime(current.expires_at, newPomodoro.expires_at)) {
          return;
        }
        // The new status ends the worker effect above, and its cleanup stops the sound.
        setAlarmRinging(false);
        setSoundBlocked(false);
      } else if (!isSessionActive(newPomodoro)) {
        // A session that finished but was not acknowledged: this tab's own worker notices that.
        return;
      }

      // E.g. the answer to this tab's own action, which already arrived as the action's result.
      if (isSamePomodoro(current, newPomodoro)) {
        return;
      }
      setError(null);
      setShowForm(false);
      setMillisecondsLeft(null);
      setPomodoro(newPomodoro);
    });

    // The backend allows a limited number of connections per user and closes the oldest one when a new one opens.
    // close() is needed: without it the browser would reconnect and push out another tab, and so on in a loop.
    source.addEventListener("replaced", function () {
      source.close();
      setLiveUpdatesReplaced(true);
    });

    source.addEventListener("open", function () {
      setLiveUpdatesLost(false);
    });

    source.addEventListener("error", function () {
      // While readyState is CONNECTING the browser retries by itself, CLOSED means it gave up.
      if (source.readyState === EventSource.CLOSED) {
        setLiveUpdatesLost(true);
      }
    });

    return function () {
      source.close();
    };
  }, []);

  // Shows the given timer state. A new end time restarts the worker through the effect above.
  function showPomodoro(newPomodoro: PomodoroDto | null): void {
    // The same state may already have arrived through the live updates, nothing to change then.
    if (isSamePomodoro(pomodoroRef.current, newPomodoro)) {
      setShowForm(false);
      return;
    }
    setMillisecondsLeft(null);
    setShowForm(false);
    setPomodoro(newPomodoro);
  }

  // Start, pause and resume all answer with the new timer state, so they are handled the same way.
  async function handleActionResult(result: PomodoroActionResult): Promise<void> {
    if (result.ok) {
      const newPomodoro = result.pomodoro;
      if (newPomodoro.status === "RUNNING") {
        if (newPomodoro.expires_at === null || Number.isNaN(new Date(newPomodoro.expires_at).getTime())) {
          setError("The server sent an invalid end time for the Pomodoro session.");
          return;
        }
      }
      setError(null);
      showPomodoro(newPomodoro);
      return;
    }

    setError(result.message);
    // The timer was changed somewhere else (e.g. in the Android app), so show its current state.
    if (result.conflict) {
      const current = await getPomodoroAction();
      if (current.ok) {
        showPomodoro(current.pomodoro);
      }
    }
  }

  async function handleStart(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    const validationError = validateDuration(minutesText);
    if (validationError !== null) {
      setError(validationError);
      return;
    }

    setBusy(true);
    const result = await startPomodoroAction(Number(minutesText));
    await handleActionResult(result);
    setBusy(false);
  }

  async function handlePause(): Promise<void> {
    setBusy(true);
    const result = await pausePomodoroAction();
    await handleActionResult(result);
    setBusy(false);
  }

  async function handleResume(): Promise<void> {
    setBusy(true);
    const result = await resumePomodoroAction();
    await handleActionResult(result);
    setBusy(false);
  }

  // Stops the sound here right away, then tells the backend, which stops the alarm on the other devices.
  async function handleStopAlarm(): Promise<void> {
    stopAlarmSound(oscillatorRef);
    setAlarmRinging(false);

    setBusy(true);
    const result = await acknowledgePomodoroAction();
    await handleActionResult(result);
    setBusy(false);
  }

  // Goes back to the form after a finished session, the last typed length is kept.
  function handleStartNewSession(): void {
    setError(null);
    showPomodoro(null);
  }

  // Shows the form instead of the paused session. The paused session stays on the server
  // until a new one is started, so the user can still go back to it.
  function handleStartOver(): void {
    setError(null);
    setShowForm(true);
  }

  function handleBackToPaused(): void {
    setError(null);
    setShowForm(false);
  }

  let errorMessage: ReactNode = null;
  if (error !== null) {
    errorMessage = (
      <p role="alert" className="mt-3 rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-left text-sm text-red-700">
        {error}
      </p>
    );
  }

  let liveUpdatesNote: ReactNode = null;
  if (liveUpdatesReplaced) {
    liveUpdatesNote = (
      <p className="mt-3 text-sm text-stone-500">
        Live updates are paused because the timer is open in too many tabs or devices. Reload the page to resume.
      </p>
    );
  } else if (liveUpdatesLost) {
    liveUpdatesNote = (
      <p className="mt-3 text-sm text-stone-500">
        Changes made on your other devices are not shown here. Reload the page to try again.
      </p>
    );
  }

  if (pomodoro === null || showForm) {
    let startLabel = "Start";
    if (busy) {
      startLabel = "Starting...";
    }

    // Only shown after "Start over" on a paused session.
    let backToPaused: ReactNode = null;
    if (pomodoro !== null) {
      backToPaused = (
        <div className="mt-4 flex flex-col items-start gap-2">
          <p className="text-sm text-stone-500">Starting a new session discards the paused one.</p>
          <button type="button" onClick={handleBackToPaused} disabled={busy} className={secondaryButtonClass}>
            Back to paused session
          </button>
        </div>
      );
    }

    // noValidate: the browser's own min/max popup is skipped, so the message above is always used.
    return (
      <div className="mx-auto max-w-sm rounded-md border border-peach bg-sand p-6 shadow-sm">
        <form onSubmit={handleStart} noValidate className="flex flex-col gap-2">
          <label htmlFor="pomodoro-minutes" className="text-sm text-stone-600">
            Session length (minutes, {MIN_DURATION_MINUTES}–{MAX_DURATION_MINUTES})
          </label>
          <div className="flex gap-2">
            <input
              id="pomodoro-minutes"
              type="number"
              value={minutesText}
              onChange={(e) => setMinutesText(e.target.value)}
              min={MIN_DURATION_MINUTES}
              max={MAX_DURATION_MINUTES}
              step={1}
              className="w-full min-w-0 flex-1 rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 transition-colors duration-200 focus:border-accent focus:outline-none"
            />
            <button type="submit" disabled={busy} className={primaryButtonClass}>
              {startLabel}
            </button>
          </div>
        </form>
        {errorMessage}
        {backToPaused}
        {liveUpdatesNote}
      </div>
    );
  }

  if (pomodoro.status === "PAUSED") {
    let pausedTimeText = "--:--";
    if (pomodoro.remaining_ms !== null) {
      pausedTimeText = formatTime(pomodoro.remaining_ms);
    }

    let resumeLabel = "Resume";
    if (busy) {
      resumeLabel = "Resuming...";
    }

    return (
      <div className="mx-auto max-w-sm rounded-md border border-peach bg-sand p-6 text-center shadow-sm">
        <p className="text-6xl font-semibold tabular-nums text-stone-600">{pausedTimeText}</p>
        <p className="mt-2 text-stone-600">Paused.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button type="button" onClick={handleResume} disabled={busy} className={primaryButtonClass}>
            {resumeLabel}
          </button>
          <button type="button" onClick={handleStartOver} disabled={busy} className={secondaryButtonClass}>
            Start over
          </button>
        </div>
        {errorMessage}
        {liveUpdatesNote}
      </div>
    );
  }

  // The alarm was stopped, here or on another device. Disabled while busy, so the answer to
  // "Stop alarm" cannot bring this view back after the user already moved on to the form.
  if (pomodoro.status === "ACKNOWLEDGED") {
    return (
      <div className="mx-auto max-w-sm rounded-md border border-peach bg-sand p-6 text-center shadow-sm">
        <p className="text-6xl font-semibold tabular-nums text-stone-800">{formatTime(0)}</p>
        <p className="mt-2 text-stone-600">Session finished.</p>
        <button type="button" onClick={handleStartNewSession} disabled={busy} className={`mt-6 ${secondaryButtonClass}`}>
          Start a new session
        </button>
        {errorMessage}
        {liveUpdatesNote}
      </div>
    );
  }

  // The session is running (or has just finished while the page was open).
  let timeText = "--:--";
  let statusText = "Loading...";
  if (millisecondsLeft !== null && runningExpiresAt !== null) {
    timeText = formatTime(millisecondsLeft);
    if (millisecondsLeft > 0) {
      const endTime = new Date(runningExpiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      // Breaks are only started in the Android app, the website shows them like any other session.
      let kindText = "Focus time";
      if (pomodoro.kind === "BREAK") {
        kindText = "Break";
      }
      statusText = `${kindText}. Ends at ${endTime}.`;
    } else {
      statusText = "Session finished.";
    }
  }

  let bottomPanel: ReactNode = null;
  if (alarmRinging) {
    let soundBlockedHint: ReactNode = null;
    if (soundBlocked) {
      soundBlockedHint = (
        <p className="mt-1 text-sm text-amber-700">
          Your browser blocked the sound. Click anywhere on the page to hear the alarm.
        </p>
      );
    }

    bottomPanel = (
      <div
        role="alert"
        className="mt-6 rounded-md border border-peach border-l-4 border-l-accent bg-cream p-4 text-left motion-safe:animate-[fade-in_200ms_ease-out]"
      >
        <p className="font-semibold text-stone-800">Time is up!</p>
        {soundBlockedHint}
        <button type="button" onClick={handleStopAlarm} className={`mt-3 ${primaryButtonClass}`}>
          Stop alarm
        </button>
      </div>
    );
  } else if (millisecondsLeft === 0) {
    bottomPanel = (
      <button type="button" onClick={handleStartNewSession} disabled={busy} className={`mt-6 ${secondaryButtonClass}`}>
        Start a new session
      </button>
    );
  } else if (millisecondsLeft !== null) {
    let pauseLabel = "Pause";
    if (busy) {
      pauseLabel = "Pausing...";
    }
    bottomPanel = (
      <button type="button" onClick={handlePause} disabled={busy} className={`mt-6 ${secondaryButtonClass}`}>
        {pauseLabel}
      </button>
    );
  }

  return (
    <div className="mx-auto max-w-sm rounded-md border border-peach bg-sand p-6 text-center shadow-sm">
      <p className="text-6xl font-semibold tabular-nums text-stone-800">{timeText}</p>
      <p className="mt-2 text-stone-600">{statusText}</p>
      {bottomPanel}
      {errorMessage}
      {liveUpdatesNote}
    </div>
  );
}
