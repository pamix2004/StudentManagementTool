import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formStyles as styles } from "@/components/calendarEventFormStyles";
import { toLocalDateTime } from "@/lib/calendarDates";
import { MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH, PRIORITIES, PRIORITY_BADGE, formatDeadline } from "@/lib/kanban";
import type { KanbanCardPriority } from "@/lib/types";

export type NewCardValues = {
  title: string;
  // null when the field was left empty.
  description: string | null;
  // e.g. "2026-11-05T18:00:00", or null for no deadline.
  deadline: string | null;
  priority: KanbanCardPriority | null;
};

type Props = {
  columnTitle: string;
  // Saves the card and returns an error message, or null when it was saved.
  onAdd: (card: NewCardValues) => Promise<string | null>;
  onClose: () => void;
};

// Picking a deadline opens two system dialogs one after the other: first the day, then the time.
type PickerStep = "date" | "time" | null;

// The time offered when the user picks a deadline for the first time: the next full hour.
function nextFullHour(): Date {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);
  return date;
}

export default function AddKanbanCardForm({ columnTitle, onAdd, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState<Date | null>(null);
  const [priority, setPriority] = useState<KanbanCardPriority | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const [pickerStep, setPickerStep] = useState<PickerStep>(null);
  // The value shown in the open picker. After the day is picked it holds that day, the time is picked next.
  const [pickerValue, setPickerValue] = useState<Date>(nextFullHour);

  function openDeadlinePicker() {
    setPickerValue(deadline ?? nextFullHour());
    setPickerStep("date");
  }

  function handleDayPicked(day: Date) {
    setPickerValue(day);
    setPickerStep("time");
  }

  // Only the hours and minutes are taken from the time picker, the day comes from the first dialog.
  function handleTimePicked(time: Date) {
    const picked = new Date(pickerValue);
    picked.setHours(time.getHours(), time.getMinutes(), 0, 0);
    setDeadline(picked);
    setPickerStep(null);
  }

  async function handleAdd() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("The card needs a title.");
      return;
    }

    setError(null);
    setIsSaving(true);

    const message = await onAdd({
      title: trimmedTitle,
      // An empty description is sent as null, the same as "no description".
      description: description.trim() || null,
      deadline: deadline ? toLocalDateTime(deadline) : null,
      priority,
    });
    if (message) {
      setError(message);
      setIsSaving(false);
      return;
    }

    onClose();
  }

  // Also called by the Android back button. Ignored while saving, so the result of the request is not lost.
  function handleClose() {
    if (!isSaving) {
      onClose();
    }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={handleClose}>
      {/* The modal covers the whole display, the insets keep the form away from the status and navigation bars. */}
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      >
        <View style={styles.header}>
          <Pressable onPress={handleClose} disabled={isSaving} hitSlop={8}>
            <Text style={styles.headerAction}>Cancel</Text>
          </Pressable>

          <Text style={styles.heading}>New card</Text>

          <Pressable onPress={handleAdd} disabled={isSaving} hitSlop={8}>
            {isSaving ? (
              <ActivityIndicator color="#C2652A" />
            ) : (
              <Text style={[styles.headerAction, styles.headerActionPrimary]}>Add</Text>
            )}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <Text style={styles.timeLabel}>In {columnTitle}</Text>

          {error && <Text style={styles.error}>{error}</Text>}

          <TextInput
            style={styles.input}
            placeholder="Card title"
            placeholderTextColor="#A8998B"
            value={title}
            onChangeText={setTitle}
            maxLength={MAX_TITLE_LENGTH}
            editable={!isSaving}
            autoFocus
          />
          <TextInput
            style={[styles.input, styles.descriptionInput]}
            placeholder="Description (optional)"
            placeholderTextColor="#A8998B"
            value={description}
            onChangeText={setDescription}
            maxLength={MAX_DESCRIPTION_LENGTH}
            editable={!isSaving}
            multiline
            textAlignVertical="top"
          />

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Deadline <Text style={styles.sectionHint}>(optional)</Text>
            </Text>
            <View style={styles.chips}>
              <Pressable
                style={[styles.chip, styles.chipAdd, isSaving && styles.disabled]}
                onPress={openDeadlinePicker}
                disabled={isSaving}
              >
                <Text style={styles.chipText}>
                  {deadline ? formatDeadline(toLocalDateTime(deadline)) : "+ Set deadline"}
                </Text>
              </Pressable>
              {deadline && (
                <Pressable
                  style={[styles.chip, isSaving && styles.disabled]}
                  onPress={() => setDeadline(null)}
                  disabled={isSaving}
                  accessibilityLabel="Remove deadline"
                >
                  <Text style={styles.chipText}>No deadline</Text>
                  <Text style={styles.chipRemove}>×</Text>
                </Pressable>
              )}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Priority</Text>
            <View style={styles.chips}>
              {[null, ...PRIORITIES].map((value) => {
                const isSelected = priority === value;
                return (
                  <Pressable
                    key={value ?? "none"}
                    style={[styles.chip, isSelected && styles.chipSelected]}
                    onPress={() => setPriority(value)}
                    disabled={isSaving}
                    // Tells screen readers which priority is currently picked.
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipSelectedText]}>
                      {value ? PRIORITY_BADGE[value].label : "None"}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>

        {/* The picker opens as a system dialog as soon as it is rendered, and is removed again when it closes.
            The key makes React create a new picker for the second (time) dialog. */}
        {pickerStep && (
          <DateTimePicker
            key={pickerStep}
            mode={pickerStep}
            value={pickerValue}
            presentation="dialog"
            is24Hour
            accentColor="#C2652A"
            onValueChange={(_event, date) => (pickerStep === "date" ? handleDayPicked(date) : handleTimePicked(date))}
            onDismiss={() => setPickerStep(null)}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}
