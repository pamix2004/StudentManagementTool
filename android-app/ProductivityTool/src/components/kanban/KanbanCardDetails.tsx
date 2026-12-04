import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formStyles as styles } from "@/components/calendarEventFormStyles";
import { getTags } from "@/lib/api/tags";
import { parseLocalDateTime, toLocalDateTime } from "@/lib/calendarDates";
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  PRIORITIES,
  PRIORITY_BADGE,
  formatDeadline,
  isDeadlinePassed,
} from "@/lib/kanban";
import type { KanbanCard, KanbanCardPriority, KanbanColumn, Tag } from "@/lib/types";

// Picking a deadline opens two system dialogs one after the other: first the day, then the time.
type PickerStep = "date" | "time" | null;

// The time offered when the card has no deadline yet: the next full hour.
function nextFullHour(): Date {
  const date = new Date();
  date.setHours(date.getHours() + 1, 0, 0, 0);
  return date;
}

type Props = {
  // The card being shown. The screen passes it again with new tags after onAddTag / onRemoveTag worked.
  card: KanbanCard;
  // All columns of the board, sorted by position. The card can be moved to any of them.
  columns: KanbanColumn[];
  // Saves the title and description and returns an error message, or null when they were saved.
  onSave: (title: string, description: string | null) => Promise<string | null>;
  // Saves a new deadline, e.g. "2026-11-05T18:00:00" (null removes it). Returns an error message, or null when it worked.
  onChangeDeadline: (deadline: string | null) => Promise<string | null>;
  // Saves a new priority (null removes it). Returns an error message, or null when it worked.
  onChangePriority: (priority: KanbanCardPriority | null) => Promise<string | null>;
  // Attach / detach one tag in the backend. Return an error message, or null when it worked.
  onAddTag: (tagId: number) => Promise<string | null>;
  onRemoveTag: (tagId: number) => Promise<string | null>;
  // Moves the card to the bottom of another column. Returns an error message, or null when it worked.
  onMove: (columnId: number) => Promise<string | null>;
  // Moves the card to the archive of the board (it is unlinked from its column). Returns an error message,
  // or null when it worked (then the screen closes the details).
  onArchive: () => Promise<string | null>;
  // Deletes the card. Returns an error message, or null when it worked (then the screen closes the details).
  onDelete: () => Promise<string | null>;
  onClose: () => void;
};

// Opened by tapping a card. Shows the whole card and lets the user change its title, description, deadline,
// priority and tags. Title and description are saved with the Save button, the deadline, priority, tags
// and the column are saved right away. At the bottom the card can be archived (it can be restored from the
// archive of the board later) or deleted; "Delete card" asks for confirmation first.
export default function KanbanCardDetails({
  card,
  columns,
  onSave,
  onChangeDeadline,
  onChangePriority,
  onAddTag,
  onRemoveTag,
  onMove,
  onArchive,
  onDelete,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // All tags of the user, the ones not attached to the card yet are offered under "Add a tag".
  const [userTags, setUserTags] = useState<Tag[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState(true);
  const [userTagsError, setUserTagsError] = useState<string | null>(null);
  // True while a tag is being added or removed, so only one tag request runs at a time.
  const [isSavingTag, setIsSavingTag] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);
  // True while the card is being moved to another column.
  const [isMoving, setIsMoving] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);
  // True while a new priority is being saved.
  const [isSavingPriority, setIsSavingPriority] = useState(false);
  const [priorityError, setPriorityError] = useState<string | null>(null);
  // True while a new deadline is being saved.
  const [isSavingDeadline, setIsSavingDeadline] = useState(false);
  const [deadlineError, setDeadlineError] = useState<string | null>(null);
  const [pickerStep, setPickerStep] = useState<PickerStep>(null);
  // The value shown in the open picker. After the day is picked it holds that day, the time is picked next.
  const [pickerValue, setPickerValue] = useState<Date>(nextFullHour);
  // True while the card is being deleted.
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // True while the card is being archived.
  const [isArchiving, setIsArchiving] = useState(false);

  const columnTitle = columns.find((column) => column.id === card.kanbanColumnId)?.title ?? null;

  // Loads the tags once when the details open, so tags created in the meantime are included.
  useEffect(() => {
    // Set when the details close before the answer arrives, then the answer is ignored.
    let cancelled = false;

    getTags().then((result) => {
      if (cancelled) return;

      if (result.ok) {
        setUserTags(result.tags);
      } else {
        setUserTagsError(result.message);
      }
      setIsLoadingTags(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const tagsToAdd = userTags.filter((userTag) => !card.tags.some((tag) => tag.id === userTag.id));

  async function changeTag(change: (tagId: number) => Promise<string | null>, tagId: number) {
    if (isSavingTag) return;

    setIsSavingTag(true);
    setTagError(null);
    setTagError(await change(tagId));
    setIsSavingTag(false);
  }

  async function changePriority(priority: KanbanCardPriority | null) {
    if (isSavingPriority || priority === card.priority) return;

    setIsSavingPriority(true);
    setPriorityError(null);
    setPriorityError(await onChangePriority(priority));
    setIsSavingPriority(false);
  }

  // The picker starts at the current deadline, or at the next full hour when the card has none.
  function openDeadlinePicker() {
    if (card.deadline !== null) {
      setPickerValue(parseLocalDateTime(card.deadline));
    } else {
      setPickerValue(nextFullHour());
    }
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
    setPickerStep(null);
    changeDeadline(toLocalDateTime(picked));
  }

  function handlePickerValue(date: Date) {
    if (pickerStep === "date") {
      handleDayPicked(date);
    } else {
      handleTimePicked(date);
    }
  }

  async function changeDeadline(deadline: string | null) {
    if (isSavingDeadline || deadline === card.deadline) {
      return;
    }

    setIsSavingDeadline(true);
    setDeadlineError(null);
    setDeadlineError(await onChangeDeadline(deadline));
    setIsSavingDeadline(false);
  }

  async function moveTo(columnId: number) {
    if (isMoving || columnId === card.kanbanColumnId) return;

    setIsMoving(true);
    setMoveError(null);
    setMoveError(await onMove(columnId));
    setIsMoving(false);
  }

  async function handleSave() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("The card needs a title.");
      return;
    }

    setError(null);
    setIsSaving(true);

    // An emptied description is allowed, it removes the description.
    const message = await onSave(trimmedTitle, description.trim() || null);
    if (message) {
      setError(message);
      setIsSaving(false);
      return;
    }

    onClose();
  }

  // The same native dialog as when deleting a tag. Nothing is sent until the user taps "Delete" in it.
  function confirmDelete() {
    Alert.alert("Delete card", `Delete the card "${card.title}"? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: handleDelete },
    ]);
  }

  async function handleDelete() {
    if (isDeleting) {
      return;
    }

    setIsDeleting(true);
    setDeleteError(null);
    const message = await onDelete();
    // On success the screen removes the card and closes the details, so the state only changes after an error.
    if (message !== null) {
      setDeleteError(message);
      setIsDeleting(false);
    }
  }

  // Not confirmed, because an archived card can be restored from the archive of the board.
  // Archive errors are shown in the same place as delete errors, right above both buttons.
  async function handleArchive() {
    if (isArchiving || isDeleting) {
      return;
    }

    setIsArchiving(true);
    setDeleteError(null);
    const message = await onArchive();
    // On success the screen removes the card and closes the details, so the state only changes after an error.
    if (message !== null) {
      setDeleteError(message);
      setIsArchiving(false);
    }
  }

  // Also called by the Android back button. Ignored while saving, archiving or deleting, so the result of the request is not lost.
  function handleClose() {
    if (!isSaving && !isDeleting && !isArchiving) {
      onClose();
    }
  }

  // The deadline under the header. A deadline that has passed is shown in red, like the card on the board.
  let deadlineInfo = null;
  if (card.deadline !== null) {
    if (isDeadlinePassed(card.deadline, new Date())) {
      deadlineInfo = (
        <Text style={[styles.timeLabel, { color: "#B3261E", fontWeight: "600" }]}>
          Overdue: {formatDeadline(card.deadline)}
        </Text>
      );
    } else {
      deadlineInfo = <Text style={styles.timeLabel}>Due {formatDeadline(card.deadline)}</Text>;
    }
  }

  let deadlineChipText: string;
  if (card.deadline !== null) {
    deadlineChipText = formatDeadline(card.deadline);
  } else {
    deadlineChipText = "+ Set deadline";
  }

  let removeDeadlineChip = null;
  if (card.deadline !== null) {
    removeDeadlineChip = (
      <Pressable
        style={[styles.chip, isSavingDeadline && styles.disabled]}
        onPress={() => changeDeadline(null)}
        disabled={isSavingDeadline}
        accessibilityLabel="Remove deadline"
      >
        <Text style={styles.chipText}>No deadline</Text>
        <Text style={styles.chipRemove}>×</Text>
      </Pressable>
    );
  }

  let deadlineSpinner = null;
  if (isSavingDeadline) {
    deadlineSpinner = <ActivityIndicator color="#C2652A" />;
  }

  let deadlineErrorText = null;
  if (deadlineError !== null) {
    deadlineErrorText = <Text style={styles.error}>{deadlineError}</Text>;
  }

  // The picker opens as a system dialog as soon as it is rendered, and is removed again when it closes.
  // The key makes React create a new picker for the second (time) dialog.
  let deadlinePicker = null;
  if (pickerStep !== null) {
    deadlinePicker = (
      <DateTimePicker
        key={pickerStep}
        mode={pickerStep}
        value={pickerValue}
        presentation="dialog"
        is24Hour
        accentColor="#C2652A"
        onValueChange={(_event, date) => handlePickerValue(date)}
        onDismiss={() => setPickerStep(null)}
      />
    );
  }

  let archiveButtonContent;
  if (isArchiving) {
    archiveButtonContent = <ActivityIndicator color="#C2652A" />;
  } else {
    archiveButtonContent = <Text style={[styles.deleteText, { color: "#7A4A26" }]}>Archive card</Text>;
  }

  // While one of the requests at the bottom runs, the other buttons are disabled.
  const isBusy = isSaving || isDeleting || isArchiving;

  let deleteButtonContent;
  if (isDeleting) {
    deleteButtonContent = <ActivityIndicator color="#B3261E" />;
  } else {
    deleteButtonContent = <Text style={styles.deleteText}>Delete card</Text>;
  }

  return (
    <Modal visible animationType="slide" onRequestClose={handleClose}>
      {/* The modal covers the whole display, the insets keep the form away from the status and navigation bars. */}
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      >
        <View style={styles.header}>
          <Pressable onPress={handleClose} disabled={isBusy} hitSlop={8}>
            <Text style={styles.headerAction}>Cancel</Text>
          </Pressable>

          <Text style={styles.heading}>Card</Text>

          <Pressable onPress={handleSave} disabled={isBusy} hitSlop={8}>
            {isSaving ? (
              <ActivityIndicator color="#C2652A" />
            ) : (
              <Text style={[styles.headerAction, styles.headerActionPrimary]}>Save</Text>
            )}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <View style={[styles.chips, { alignItems: "center" }]}>
            {columnTitle && <Text style={styles.timeLabel}>In {columnTitle}</Text>}
            {deadlineInfo}
          </View>

          {error && <Text style={styles.error}>{error}</Text>}

          <TextInput
            style={styles.input}
            placeholder="Title"
            placeholderTextColor="#A8998B"
            value={title}
            onChangeText={setTitle}
            maxLength={MAX_TITLE_LENGTH}
            editable={!isSaving}
          />
          <TextInput
            style={[styles.input, styles.descriptionInput]}
            placeholder="Add a description..."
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
              Deadline <Text style={styles.sectionHint}>(saved right away)</Text>
            </Text>

            <View style={styles.chips}>
              <Pressable
                style={[styles.chip, styles.chipAdd, isSavingDeadline && styles.disabled]}
                onPress={openDeadlinePicker}
                disabled={isSavingDeadline}
                accessibilityLabel="Change deadline"
              >
                <Text style={styles.chipText}>{deadlineChipText}</Text>
              </Pressable>
              {removeDeadlineChip}
              {deadlineSpinner}
            </View>

            {deadlineErrorText}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Priority <Text style={styles.sectionHint}>(saved right away)</Text>
            </Text>

            <View style={styles.chips}>
              {[null, ...PRIORITIES].map((value) => {
                const isSelected = value === card.priority;
                return (
                  <Pressable
                    key={value ?? "none"}
                    style={[styles.chip, isSelected && styles.chipSelected, isSavingPriority && !isSelected && styles.disabled]}
                    onPress={() => changePriority(value)}
                    disabled={isSavingPriority || isSelected}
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
              {isSavingPriority && <ActivityIndicator color="#C2652A" />}
            </View>

            {priorityError && <Text style={styles.error}>{priorityError}</Text>}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Column <Text style={styles.sectionHint}>(the card is moved right away, to the bottom of the column)</Text>
            </Text>

            <View style={styles.chips}>
              {columns.map((column) => {
                const isCurrent = column.id === card.kanbanColumnId;
                return (
                  <Pressable
                    key={column.id}
                    style={[styles.chip, isCurrent && styles.chipSelected, isMoving && !isCurrent && styles.disabled]}
                    onPress={() => moveTo(column.id)}
                    disabled={isMoving || isCurrent}
                    accessibilityLabel={isCurrent ? `In column ${column.title}` : `Move to column ${column.title}`}
                    accessibilityState={{ selected: isCurrent }}
                  >
                    <Text style={[styles.chipText, isCurrent && styles.chipSelectedText]}>{column.title}</Text>
                  </Pressable>
                );
              })}
              {isMoving && <ActivityIndicator color="#C2652A" />}
            </View>

            {moveError && <Text style={styles.error}>{moveError}</Text>}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Tags <Text style={styles.sectionHint}>(changes are saved right away)</Text>
            </Text>

            {card.tags.length === 0 ? (
              <Text style={styles.message}>No tags.</Text>
            ) : (
              <View style={styles.chips}>
                {card.tags.map((tag) => (
                  <Pressable
                    key={tag.id}
                    style={[styles.chip, isSavingTag && styles.disabled]}
                    onPress={() => changeTag(onRemoveTag, tag.id)}
                    disabled={isSavingTag}
                    accessibilityLabel={`Remove tag ${tag.name}`}
                  >
                    <Text style={styles.chipText}>{tag.name}</Text>
                    <Text style={styles.chipRemove}>×</Text>
                  </Pressable>
                ))}
              </View>
            )}

            {tagError && <Text style={styles.error}>{tagError}</Text>}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Add a tag</Text>

            {isLoadingTags ? (
              <Text style={styles.message}>Loading tags...</Text>
            ) : userTagsError ? (
              <Text style={styles.error}>{userTagsError}</Text>
            ) : userTags.length === 0 ? (
              <Text style={styles.message}>You have no tags yet.</Text>
            ) : tagsToAdd.length === 0 ? (
              <Text style={styles.message}>All your tags are already added.</Text>
            ) : (
              <View style={styles.chips}>
                {tagsToAdd.map((tag) => (
                  <Pressable
                    key={tag.id}
                    style={[styles.chip, styles.chipAdd, isSavingTag && styles.disabled]}
                    onPress={() => changeTag(onAddTag, tag.id)}
                    disabled={isSavingTag}
                    accessibilityLabel={`Add tag ${tag.name}`}
                  >
                    <Text style={styles.chipText}>+ {tag.name}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {/* At the very bottom, away from the other buttons, so it is not tapped by mistake. */}
          <View style={styles.section}>
            {deleteError !== null && <Text style={styles.error}>{deleteError}</Text>}
            <Pressable
              style={[styles.deleteButton, { borderColor: "#E8D5C4" }, isBusy && styles.disabled]}
              onPress={handleArchive}
              disabled={isBusy}
              accessibilityRole="button"
            >
              {archiveButtonContent}
            </Pressable>
            <Pressable
              style={[styles.deleteButton, isBusy && styles.disabled]}
              onPress={confirmDelete}
              disabled={isBusy}
              accessibilityRole="button"
            >
              {deleteButtonContent}
            </Pressable>
          </View>
        </ScrollView>

        {deadlinePicker}
      </KeyboardAvoidingView>
    </Modal>
  );
}
