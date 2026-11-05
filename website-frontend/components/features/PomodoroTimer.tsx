"use client";

// Client component: it runs a Web Worker, uses localStorage and plays sound, which only exist in the browser.

import { SubmitEvent, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { startPomodoroAction } from "@/app/pomodoro/actions";
import type { PomodoroWorkerMessage, PomodoroWorkerRequest } from "@/components/features/pomodoroWorker";

const STORAGE_KEY = "pomodoro_expires_at";
const ALARM_LENGTH_SECONDS = 60;
const ALARM_VOLUME = 0.2;
// Same limits as the backend, checked here too so the user gets the message without a request.
const MIN_DURATION_MINUTES = 1;
const MAX_DURATION_MINUTES = 60;
const DEFAULT_DURATION_MINUTES = "25";

const secondaryButtonClass =
  "rounded-md border border-peach bg-cream px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach";
const primaryButtonClass =
  "rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover";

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

export default function PomodoroTimer() {
  // The minutes field is kept as text, so the user can clear it while typing.
  const [minutesText, setMinutesText] = useState(DEFAULT_DURATION_MINUTES);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // End time sent by the backend, null while no session is running (the form is shown).
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  // null until the worker sends its first message: the time left depends on the browser's clock.
  const [millisecondsLeft, setMillisecondsLeft] = useState<number | null>(null);
  const [alarmRinging, setAlarmRinging] = useState(false);
  const [soundBlocked, setSoundBlocked] = useState(false);

  // useRef keeps a value between renders without causing a re-render, like a field of a class.
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);

  // Runs whenever the backend sends a new end time, because expiresAt is in the dependency list.
  useEffect(
    function () {
      if (expiresAt === null) {
        return;
      }
      const expiresAtMs = new Date(expiresAt).getTime();

      window.localStorage.setItem(STORAGE_KEY, expiresAt);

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

      // Cleanup when the user leaves the page or a new session starts: stop the worker and the sound.
      return function () {
        worker.terminate();
        stopAlarmSound(oscillatorRef);
      };
    },
    [expiresAt]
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

  async function handleStart(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    const validationError = validateDuration(minutesText);
    if (validationError !== null) {
      setError(validationError);
      return;
    }

    setStarting(true);
    const result = await startPomodoroAction(Number(minutesText));
    setStarting(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    if (Number.isNaN(new Date(result.pomodoro.expires_at).getTime())) {
      setError("The server sent an invalid end time for the Pomodoro session.");
      return;
    }

    setError(null);
    setMillisecondsLeft(null);
    setExpiresAt(result.pomodoro.expires_at);
  }

  function handleStopAlarm(): void {
    stopAlarmSound(oscillatorRef);
    setAlarmRinging(false);
  }

  // Goes back to the form, the last typed length is kept.
  function handleStartNewSession(): void {
    setMillisecondsLeft(null);
    setExpiresAt(null);
  }

  if (expiresAt === null) {
    let startLabel = "Start";
    if (starting) {
      startLabel = "Starting...";
    }

    let errorMessage: ReactNode = null;
    if (error !== null) {
      errorMessage = (
        <p role="alert" className="mt-3 rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
          {error}
        </p>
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
            <button
              type="submit"
              disabled={starting}
              className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {startLabel}
            </button>
          </div>
        </form>
        {errorMessage}
      </div>
    );
  }

  let timeText = "--:--";
  let statusText = "Starting...";
  if (millisecondsLeft !== null) {
    timeText = formatTime(millisecondsLeft);
    if (millisecondsLeft > 0) {
      const endTime = new Date(expiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      statusText = `Focus time. Ends at ${endTime}.`;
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
      <button type="button" onClick={handleStartNewSession} className={`mt-6 ${secondaryButtonClass}`}>
        Start a new session
      </button>
    );
  }

  return (
    <div className="mx-auto max-w-sm rounded-md border border-peach bg-sand p-6 text-center shadow-sm">
      <p className="text-6xl font-semibold tabular-nums text-stone-800">{timeText}</p>
      <p className="mt-2 text-stone-600">{statusText}</p>
      {bottomPanel}
    </div>
  );
}
