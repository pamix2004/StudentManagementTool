import { useState } from "react";
import {
  ActivityIndicator,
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
import type { Note } from "@/lib/types";

// Same limits as the backend.
const MAX_TITLE_LENGTH = 255;
const MAX_BODY_LENGTH = 65535;

type Props = {
  // The note being edited, or null when a new note is created.
  note: Note | null;
  // Saves the note and returns an error message, or null when it was saved.
  onSave: (title: string, body: string) => Promise<string | null>;
  onClose: () => void;
};

export default function NoteForm({ note, onSave, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState(note?.title ?? "");
  const [body, setBody] = useState(note?.body ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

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

          <Text style={styles.heading}>{note ? "Edit note" : "New note"}</Text>

          <Pressable onPress={handleSave} disabled={isSaving} hitSlop={8}>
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
});
