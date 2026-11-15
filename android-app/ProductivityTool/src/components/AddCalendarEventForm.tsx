import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formStyles as styles } from "@/components/calendarEventFormStyles";
import { getTags } from "@/lib/api/tags";
import type { Tag } from "@/lib/types";

// Same limits as the backend.
const MAX_TITLE_LENGTH = 255;
const MAX_DESCRIPTION_LENGTH = 5000;

type Props = {
  // The selected time range, already formatted for display.
  timeLabel: string;
  // Saves the event and returns an error message, or null when it was saved.
  onAdd: (title: string, description: string, tagIds: number[]) => Promise<string | null>;
  onClose: () => void;
};

// Form for a new calendar event. The time comes from the slot the user picked on the calendar,
// so the form only asks for a title, a description and tags.
export default function AddCalendarEventForm({ timeLabel, onAdd, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // The user's tags, offered below the description.
  const [tags, setTags] = useState<Tag[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState(true);
  const [tagsError, setTagsError] = useState<string | null>(null);
  // Ids of the tags the user tapped.
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  // Loads the tags once when the form opens, so tags created in the meantime are included.
  useEffect(() => {
    // Set when the form closes before the answer arrives, then the answer is ignored.
    let cancelled = false;

    getTags().then((result) => {
      if (cancelled) return;

      if (result.ok) {
        setTags(result.tags);
      } else {
        setTagsError(result.message);
      }
      setIsLoadingTags(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  function toggleTag(tagId: number) {
    setSelectedTagIds((current) =>
      current.includes(tagId) ? current.filter((id) => id !== tagId) : [...current, tagId],
    );
  }

  async function handleAdd() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("The event needs a title.");
      return;
    }

    setError(null);
    setIsSaving(true);

    const message = await onAdd(trimmedTitle, description.trim(), selectedTagIds);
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

          <Text style={styles.heading}>New event</Text>

          <Pressable onPress={handleAdd} disabled={isSaving} hitSlop={8}>
            {isSaving ? (
              <ActivityIndicator color="#C2652A" />
            ) : (
              <Text style={[styles.headerAction, styles.headerActionPrimary]}>Add</Text>
            )}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <Text style={styles.timeLabel}>{timeLabel}</Text>

          {error && <Text style={styles.error}>{error}</Text>}

          <TextInput
            style={styles.input}
            placeholder="Title, e.g. Study for the exam"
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
            <Text style={styles.sectionLabel}>Tags</Text>

            {isLoadingTags ? (
              <Text style={styles.message}>Loading tags...</Text>
            ) : tagsError ? (
              <Text style={styles.error}>{tagsError}</Text>
            ) : tags.length === 0 ? (
              <Text style={styles.message}>You have no tags yet.</Text>
            ) : (
              <View style={styles.chips}>
                {tags.map((tag) => {
                  const isSelected = selectedTagIds.includes(tag.id);
                  return (
                    <Pressable
                      key={tag.id}
                      style={[styles.chip, isSelected && styles.chipSelected]}
                      onPress={() => toggleTag(tag.id)}
                      disabled={isSaving}
                      // Tells screen readers whether the tag is currently picked.
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: isSelected }}
                    >
                      <Text style={[styles.chipText, isSelected && styles.chipSelectedText]}>{tag.name}</Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
