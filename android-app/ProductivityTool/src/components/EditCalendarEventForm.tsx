import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formStyles as styles } from "@/components/calendarEventFormStyles";
import { getTags } from "@/lib/api/tags";
import type { CalendarEvent, Tag } from "@/lib/types";

// Same limits as the backend.
const MAX_TITLE_LENGTH = 255;
const MAX_DESCRIPTION_LENGTH = 5000;

type Props = {
  // The event being edited. The screen passes it again with new tags after onAddTag / onRemoveTag worked.
  event: CalendarEvent;
  // The event's time range, already formatted for display.
  timeLabel: string;
  // Saves the title and description and returns an error message, or null when they were saved.
  onSave: (title: string, description: string) => Promise<string | null>;
  // Attach / detach one tag in the backend. Return an error message, or null when it worked.
  onAddTag: (tagId: number) => Promise<string | null>;
  onRemoveTag: (tagId: number) => Promise<string | null>;
  // Deletes the event. Returns an error message, or null when it worked (then the screen closes the form).
  onDelete: () => Promise<string | null>;
  onClose: () => void;
};

// Form opened by tapping an event. Lets the user change its title, description and tags.
// The time is changed by dragging the event on the calendar, so it is only shown here.
// Title and description are saved with the Save button, tags are saved right away.
// The "Delete event" button at the bottom asks for confirmation first.
export default function EditCalendarEventForm({ event, timeLabel, onSave, onAddTag, onRemoveTag, onDelete, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState(event.title);
  const [description, setDescription] = useState(event.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // All tags of the user, the ones not attached to the event yet are offered under "Add a tag".
  const [userTags, setUserTags] = useState<Tag[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState(true);
  const [userTagsError, setUserTagsError] = useState<string | null>(null);
  // True while a tag is being added or removed, so only one tag request runs at a time.
  const [isSavingTag, setIsSavingTag] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);
  // True while the event is being deleted.
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Loads the tags once when the form opens, so tags created in the meantime are included.
  useEffect(() => {
    // Set when the form closes before the answer arrives, then the answer is ignored.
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

  const tagsToAdd = userTags.filter((userTag) => !event.tags.some((tag) => tag.id === userTag.id));

  async function changeTag(change: (tagId: number) => Promise<string | null>, tagId: number) {
    if (isSavingTag) return;

    setIsSavingTag(true);
    setTagError(null);
    setTagError(await change(tagId));
    setIsSavingTag(false);
  }

  async function handleSave() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("The event needs a title.");
      return;
    }

    setError(null);
    setIsSaving(true);

    const message = await onSave(trimmedTitle, description.trim());
    if (message) {
      setError(message);
      setIsSaving(false);
      return;
    }

    onClose();
  }

  // The same native dialog as when deleting a tag. Nothing is sent until the user taps "Delete" in it.
  function confirmDelete() {
    Alert.alert("Delete event", `Delete the event "${event.title}"? This cannot be undone.`, [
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
    // On success the screen removes the event and closes the form, so the state only changes after an error.
    if (message !== null) {
      setDeleteError(message);
      setIsDeleting(false);
    }
  }

  // Also called by the Android back button. Ignored while saving or deleting, so the result of the request is not lost.
  function handleClose() {
    if (!isSaving && !isDeleting) {
      onClose();
    }
  }

  let deleteButtonContent;
  if (isDeleting) {
    deleteButtonContent = <ActivityIndicator color="#B3261E" />;
  } else {
    deleteButtonContent = <Text style={styles.deleteText}>Delete event</Text>;
  }

  return (
    <Modal visible animationType="slide" onRequestClose={handleClose}>
      {/* The modal covers the whole display, the insets keep the form away from the status and navigation bars. */}
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      >
        <View style={styles.header}>
          <Pressable onPress={handleClose} disabled={isSaving || isDeleting} hitSlop={8}>
            <Text style={styles.headerAction}>Cancel</Text>
          </Pressable>

          <Text style={styles.heading}>Edit event</Text>

          <Pressable onPress={handleSave} disabled={isSaving || isDeleting} hitSlop={8}>
            {isSaving ? (
              <ActivityIndicator color="#C2652A" />
            ) : (
              <Text style={[styles.headerAction, styles.headerActionPrimary]}>Save</Text>
            )}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <Text style={styles.timeLabel}>{timeLabel}</Text>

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
              Tags <Text style={styles.sectionHint}>(changes are saved right away)</Text>
            </Text>

            {event.tags.length === 0 ? (
              <Text style={styles.message}>No tags.</Text>
            ) : (
              <View style={styles.chips}>
                {event.tags.map((tag) => (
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
              style={[styles.deleteButton, (isSaving || isDeleting) && styles.disabled]}
              onPress={confirmDelete}
              disabled={isSaving || isDeleting}
              accessibilityRole="button"
            >
              {deleteButtonContent}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
