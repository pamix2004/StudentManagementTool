import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getTags } from "@/lib/api/tags";
import type { Note, Tag } from "@/lib/types";

// Same limits as the backend.
const MAX_TITLE_LENGTH = 255;
const MAX_BODY_LENGTH = 65535;

type Props = {
  // The note being edited, or null when a new note is created.
  // The screen passes it again with new tags after onAddTag / onRemoveTag worked.
  note: Note | null;
  // Saves the note and returns an error message, or null when it was saved.
  onSave: (title: string, body: string) => Promise<string | null>;
  // Attach / detach one tag of an existing note in the backend. Return an error message, or null when it worked.
  onAddTag: (tagId: number) => Promise<string | null>;
  onRemoveTag: (tagId: number) => Promise<string | null>;
  // Deletes the existing note. Returns an error message, or null when it worked (then the screen closes the form).
  onDelete: () => Promise<string | null>;
  onClose: () => void;
};

// Title and body are saved with the Save button, tags are saved right away.
// A new note gets its tags after it was saved, because the tag endpoints need the id of the note.
// An existing note has a "Delete note" button at the bottom, it asks for confirmation first.
export default function NoteForm({ note, onSave, onAddTag, onRemoveTag, onDelete, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // All tags of the user, the ones not attached to the note yet are offered under "Add a tag".
  const [userTags, setUserTags] = useState<Tag[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState(true);
  const [userTagsError, setUserTagsError] = useState<string | null>(null);
  // True while a tag is being added or removed, so only one tag request runs at a time.
  const [isSavingTag, setIsSavingTag] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);
  // True while the note is being deleted.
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

  const noteTags = note?.tags ?? [];
  const tagsToAdd = userTags.filter((userTag) => !noteTags.some((tag) => tag.id === userTag.id));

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
      setError("Please enter a title.");
      return;
    }

    setError(null);
    setIsSaving(true);

    const message = await onSave(trimmedTitle, body.trim());
    if (message) {
      setError(message);
      setIsSaving(false);
      return;
    }

    onClose();
  }

  // The same native dialog as when deleting a tag or a card. Nothing is sent until the user taps "Delete" in it.
  function confirmDelete() {
    if (note === null) {
      return;
    }
    Alert.alert("Delete note", `Delete the note "${note.title}"? This cannot be undone.`, [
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
    // On success the screen removes the note and closes the form, so the state only changes after an error.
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

  // Only an existing note can be deleted, a new one is just closed with Cancel.
  let deleteSection = null;
  if (note !== null) {
    let deleteButtonContent;
    if (isDeleting) {
      deleteButtonContent = <ActivityIndicator color="#B3261E" />;
    } else {
      deleteButtonContent = <Text style={styles.deleteText}>Delete note</Text>;
    }

    let deleteErrorText = null;
    if (deleteError !== null) {
      deleteErrorText = <Text style={styles.error}>{deleteError}</Text>;
    }

    deleteSection = (
      // At the very bottom, away from the other buttons, so it is not tapped by mistake.
      <View style={styles.section}>
        {deleteErrorText}
        <Pressable
          style={[styles.deleteButton, (isSaving || isDeleting) && styles.disabled]}
          onPress={confirmDelete}
          disabled={isSaving || isDeleting}
          accessibilityRole="button"
        >
          {deleteButtonContent}
        </Pressable>
      </View>
    );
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

          <Text style={styles.heading}>{note ? "Edit note" : "New note"}</Text>

          <Pressable onPress={handleSave} disabled={isSaving || isDeleting} hitSlop={8}>
            {isSaving ? (
              <ActivityIndicator color="#C2652A" />
            ) : (
              <Text style={[styles.headerAction, styles.headerActionPrimary]}>Save</Text>
            )}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <TextInput
            style={styles.input}
            placeholder="Title"
            placeholderTextColor="#A8998B"
            value={title}
            onChangeText={setTitle}
            maxLength={MAX_TITLE_LENGTH}
            editable={!isSaving}
            autoFocus={note === null}
          />
          <TextInput
            style={[styles.input, styles.bodyInput]}
            placeholder="Write your note here"
            placeholderTextColor="#A8998B"
            value={body}
            onChangeText={setBody}
            maxLength={MAX_BODY_LENGTH}
            editable={!isSaving}
            multiline
            textAlignVertical="top"
          />

          {error && <Text style={styles.error}>{error}</Text>}

          {note === null ? (
            <Text style={styles.message}>Tags can be added after the note was saved.</Text>
          ) : (
            <>
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>
                  Tags <Text style={styles.sectionHint}>(changes are saved right away)</Text>
                </Text>

                {noteTags.length === 0 ? (
                  <Text style={styles.message}>No tags.</Text>
                ) : (
                  <View style={styles.chips}>
                    {noteTags.map((tag) => (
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
                  <Text style={styles.message}>You have no tags yet. Create them on the Tags screen.</Text>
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
            </>
          )}

          {deleteSection}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FBF7F2",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E8D5C4",
  },
  heading: {
    fontSize: 18,
    fontWeight: "700",
    color: "#3D2E22",
  },
  headerAction: {
    fontSize: 16,
    color: "#C2652A",
  },
  headerActionPrimary: {
    fontWeight: "700",
  },
  form: {
    padding: 16,
    gap: 12,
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
  bodyInput: {
    minHeight: 220,
  },
  error: {
    color: "#B3261E",
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: "#3D2E22",
  },
  sectionHint: {
    fontWeight: "400",
    color: "#7A6A5C",
  },
  message: {
    fontSize: 15,
    color: "#7A6A5C",
  },
  chips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 16,
    backgroundColor: "#F3E4D6",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 15,
    color: "#7A4A26",
  },
  // A tag that can still be added to the note.
  chipAdd: {
    borderStyle: "dashed",
    backgroundColor: "#FFFFFF",
  },
  chipRemove: {
    fontSize: 18,
    lineHeight: 20,
    color: "#B3261E",
  },
  disabled: {
    opacity: 0.5,
  },
  // Looks the same as the "Delete" button in the "Edit event" form and the kanban card details.
  deleteButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#E8C4C0",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    paddingVertical: 12,
    marginTop: 8,
  },
  deleteText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#B3261E",
  },
});
