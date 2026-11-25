import { Stack } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePomodoro } from "@/hooks/usePomodoro";
import {
  BREAK_MINUTES,
  DEFAULT_FOCUS_MINUTES,
  formatRemaining,
  MAX_FOCUS_MINUTES,
  MIN_FOCUS_MINUTES,
  nextKind,
  validateFocusMinutes,
  type PomodoroKind,
} from "@/lib/pomodoroTimer";

const FOCUS_COLOR = "#C2652A";
const BREAK_COLOR = "#6E8B5E";

export default function PomodoroScreen() {
  const insets = useSafeAreaInsets();
  const {
    isLoading,
    isBusy,
    timer,
    phase,
    remainingMs,
    notificationsAllowed,
    syncError,
    actionError,
    clearActionError,
    start,
    pause,
    resume,
    acknowledge,
    reset,
  } = usePomodoro();

  // The kind chosen on the setup view. While a timer exists, the timer's own kind is shown.
  const [selectedKind, setSelectedKind] = useState<PomodoroKind>("FOCUS");
  // Kept as text, so the user can clear the field while typing.
  const [minutesText, setMinutesText] = useState(String(DEFAULT_FOCUS_MINUTES));
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <Stack.Screen options={{ title: "Pomodoro" }} />
        <ActivityIndicator color={FOCUS_COLOR} />
      </View>
    );
  }

  const isIdle = phase === "IDLE";
  const kind = isIdle || timer === null ? selectedKind : timer.kind;
  const accent = kind === "FOCUS" ? FOCUS_COLOR : BREAK_COLOR;
  const focusMinutes = validateFocusMinutes(minutesText) === null ? Number(minutesText) : DEFAULT_FOCUS_MINUTES;

  let displayMs = remainingMs;
  if (isIdle) {
    displayMs = (kind === "FOCUS" ? focusMinutes : BREAK_MINUTES) * 60 * 1000;
  }

  let statusLabel = kind === "FOCUS" ? "Focus" : "Break";
  if (phase === "PAUSED") statusLabel += " · paused";
  if (phase === "FINISHED") statusLabel += " · finished";

  function handleStart(startKind: PomodoroKind) {
    if (startKind === "BREAK") {
      setError(null);
      start("BREAK", BREAK_MINUTES);
      return;
    }
    const validationError = validateFocusMinutes(minutesText);
    setError(validationError);
    if (validationError === null) {
      start("FOCUS", Number(minutesText));
    }
  }

  function handleDone() {
    if (timer !== null) {
      setSelectedKind(nextKind(timer.kind));
    }
    acknowledge();
  }

  function handleReset() {
    if (timer !== null) {
      setSelectedKind(timer.kind);
    }
    reset();
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "Pomodoro" }} />

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        {isIdle && (
          <View style={styles.switcher}>
            {(["FOCUS", "BREAK"] as const).map((option) => {
              const isSelected = option === selectedKind;
              return (
                <Pressable
                  key={option}
                  style={[styles.switcherOption, isSelected && styles.switcherOptionSelected]}
                  onPress={() => {
                    setSelectedKind(option);
                    setError(null);
                    clearActionError();
                  }}
                >
                  <Text style={[styles.switcherText, isSelected && styles.switcherTextSelected]}>
                    {option === "FOCUS" ? "Focus" : "Break"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={[styles.dial, { borderColor: phase === "PAUSED" ? "#E8D5C4" : accent }]}>
          <Text style={[styles.status, { color: accent }]}>{statusLabel}</Text>
          <Text style={styles.time}>{formatRemaining(displayMs)}</Text>
        </View>

        {isIdle && kind === "FOCUS" && (
          <View style={styles.field}>
            <Text style={styles.label}>
              Session length (minutes, {MIN_FOCUS_MINUTES}–{MAX_FOCUS_MINUTES})
            </Text>
            <TextInput
              style={styles.input}
              value={minutesText}
              onChangeText={(text) => {
                setMinutesText(text);
                setError(null);
              }}
              keyboardType="number-pad"
              maxLength={2}
              returnKeyType="done"
            />
          </View>
        )}

        {isIdle && kind === "BREAK" && <Text style={styles.message}>A short {BREAK_MINUTES} minute break.</Text>}

        {(error ?? actionError) && <Text style={styles.error}>{error ?? actionError}</Text>}

        {phase === "FINISHED" && (
          <Text style={styles.message}>
            {kind === "FOCUS" ? "Well done! Take a break when you are ready." : "Break is over. Ready to focus again?"}
          </Text>
        )}

        <View style={styles.actions}>
          {isIdle && (
            <ActionButton label="Start" color={accent} disabled={isBusy} onPress={() => handleStart(kind)} />
          )}

          {phase === "RUNNING" && (
            <>
              <ActionButton label="Pause" color={accent} disabled={isBusy} onPress={pause} />
              <ActionButton label="Reset" secondary disabled={isBusy} onPress={handleReset} />
            </>
          )}

          {phase === "PAUSED" && (
            <>
              <ActionButton label="Resume" color={accent} disabled={isBusy} onPress={resume} />
              <ActionButton label="Reset" secondary disabled={isBusy} onPress={handleReset} />
            </>
          )}

          {phase === "FINISHED" && (
            <>
              <ActionButton
                label={kind === "FOCUS" ? `Start ${BREAK_MINUTES} min break` : `Start focus (${focusMinutes} min)`}
                color={kind === "FOCUS" ? BREAK_COLOR : FOCUS_COLOR}
                disabled={isBusy}
                onPress={() => handleStart(nextKind(kind))}
              />
              <ActionButton label="Done" secondary disabled={isBusy} onPress={handleDone} />
            </>
          )}
        </View>

        {syncError && (
          <View style={styles.warning}>
            <Text style={styles.warningText}>{syncError} Showing the timer saved on this phone.</Text>
          </View>
        )}

        {!notificationsAllowed && (
          <View style={styles.warning}>
            <Text style={styles.warningText}>
              Notifications are turned off, so the timer cannot alert you when the app is closed.
            </Text>
            <Pressable onPress={() => Linking.openSettings()}>
              <Text style={styles.warningLink}>Open settings</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

type ActionButtonProps = {
  label: string;
  onPress: () => void;
  disabled: boolean;
  color?: string;
  secondary?: boolean;
};

function ActionButton({ label, onPress, disabled, color = FOCUS_COLOR, secondary = false }: ActionButtonProps) {
  return (
    <Pressable
      style={[
        styles.button,
        secondary ? styles.buttonSecondary : { backgroundColor: color },
        disabled && styles.buttonDisabled,
      ]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FBF7F2",
  },
  centered: {
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    alignItems: "center",
    padding: 24,
    gap: 20,
  },
  switcher: {
    flexDirection: "row",
    borderRadius: 10,
    backgroundColor: "#F3E4D6",
    padding: 4,
  },
  switcherOption: {
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 24,
  },
  switcherOptionSelected: {
    backgroundColor: "#FFFFFF",
  },
  switcherText: {
    fontSize: 16,
    color: "#7A4A26",
  },
  switcherTextSelected: {
    fontWeight: "700",
    color: "#3D2E22",
  },
  dial: {
    width: 260,
    height: 260,
    borderRadius: 130,
    borderWidth: 8,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  status: {
    fontSize: 16,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  time: {
    fontSize: 64,
    fontWeight: "700",
    color: "#3D2E22",
    fontVariant: ["tabular-nums"],
  },
  field: {
    alignSelf: "stretch",
    gap: 6,
  },
  label: {
    fontSize: 14,
    color: "#7A6A5C",
  },
  input: {
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: "#3D2E22",
  },
  message: {
    fontSize: 16,
    color: "#7A6A5C",
    textAlign: "center",
  },
  error: {
    alignSelf: "stretch",
    borderWidth: 1,
    borderColor: "#E9B8B3",
    borderRadius: 8,
    backgroundColor: "#FBEAE8",
    padding: 10,
    color: "#B3261E",
  },
  actions: {
    alignSelf: "stretch",
    gap: 12,
  },
  button: {
    alignItems: "center",
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  buttonSecondary: {
    borderWidth: 1,
    borderColor: "#E8D5C4",
    backgroundColor: "#FFFFFF",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  buttonTextSecondary: {
    color: "#3D2E22",
  },
  warning: {
    alignSelf: "stretch",
    borderWidth: 1,
    borderColor: "#EBD3A0",
    borderRadius: 8,
    backgroundColor: "#FDF3DC",
    padding: 12,
    gap: 6,
  },
  warningText: {
    color: "#7A5A1E",
  },
  warningLink: {
    color: "#C2652A",
    fontWeight: "600",
  },
});
