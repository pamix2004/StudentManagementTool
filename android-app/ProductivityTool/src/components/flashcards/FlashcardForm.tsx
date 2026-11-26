import { useState } from "react";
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

// Same limit as the backend.
const MAX_SIDE_LENGTH = 10000;

type Props = {
  // "New flashcard" or "Edit flashcard".
  heading: string;
  // Text of the confirm button, e.g. "Add" or "Save".
  saveLabel: string;
  initialFront: string;
  initialBack: string;
  // Saves the trimmed texts and returns an error message, or null when it was saved (then the form closes).
  onSave: (front: string, back: string) => Promise<string | null>;
  // Only given when an existing flashcard is edited. Returns an error message, or null when it was deleted.
  onDelete: (() => Promise<string | null>) | null;
  onClose: () => void;
};

// Full screen form with the front and back of a flashcard, used to add a new flashcard and to edit one.
export default function FlashcardForm({ heading, saveLabel, initialFront, initialBack, onSave, onDelete, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const [front, setFront] = useState(initialFront);
  const [back, setBack] = useState(initialBack);
  const [error, setError] = useState<string | null>(null);
  // True while a save or a delete request is running.
  const [isBusy, setIsBusy] = useState(false);

  async function handleSave() {
    const trimmedFront = front.trim();
    const trimmedBack = back.trim();
    if (trimmedFront === "" || trimmedBack === "") {
      setError("Please fill in both sides of the flashcard.");
      return;
    }

    // Nothing changed, so there is no need to call the backend.
    if (trimmedFront === initialFront && trimmedBack === initialBack) {
      onClose();
      return;
    }

    setError(null);
    setIsBusy(true);
    const message = await onSave(trimmedFront, trimmedBack);
    if (message !== null) {
      setError(message);
      setIsBusy(false);
      return;
    }
    onClose();
  }

  function confirmDelete() {
    Alert.alert("Delete flashcard", "Delete this flashcard? This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: handleDelete },
    ]);
  }

  async function handleDelete() {
    if (onDelete === null) {
      return;
    }

    setError(null);
    setIsBusy(true);
    const message = await onDelete();
    if (message !== null) {
      setError(message);
      setIsBusy(false);
      return;
    }
    onClose();
  }

  // Also called by the Android back button. Ignored while saving, so the result of the request is not lost.
  function handleClose() {
    if (!isBusy) {
      onClose();
    }
  }

  let saveContent;
  if (isBusy) {
    saveContent = <ActivityIndicator color="#C2652A" />;
  } else {
    saveContent = <Text style={[styles.headerAction, styles.headerActionPrimary]}>{saveLabel}</Text>;
  }

  let errorMessage = null;
  if (error !== null) {
    errorMessage = <Text style={styles.error}>{error}</Text>;
  }

  let deleteButton = null;
  if (onDelete !== null) {
    deleteButton = (
      <Pressable style={[styles.deleteButton, isBusy && styles.disabled]} onPress={confirmDelete} disabled={isBusy}>
        <Text style={styles.deleteText}>Delete flashcard</Text>
      </Pressable>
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
          <Pressable onPress={handleClose} disabled={isBusy} hitSlop={8}>
            <Text style={styles.headerAction}>Cancel</Text>
          </Pressable>
          <Text style={styles.heading}>{heading}</Text>
          <Pressable onPress={handleSave} disabled={isBusy} hitSlop={8}>
            {saveContent}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          {errorMessage}

          <Text style={styles.label}>Front (question)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. What is the capital of France?"
            placeholderTextColor="#A8998B"
            value={front}
            onChangeText={setFront}
            maxLength={MAX_SIDE_LENGTH}
            editable={!isBusy}
            autoFocus={initialFront === ""}
            multiline
            textAlignVertical="top"
          />

          <Text style={styles.label}>Back (answer)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Paris"
            placeholderTextColor="#A8998B"
            value={back}
            onChangeText={setBack}
            maxLength={MAX_SIDE_LENGTH}
            editable={!isBusy}
            multiline
            textAlignVertical="top"
          />

          {deleteButton}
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
    gap: 12,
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
    gap: 8,
  },
  label: {
    marginTop: 8,
    fontSize: 14,
    color: "#7A6A5C",
  },
  input: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: "#3D2E22",
  },
  error: {
    borderWidth: 1,
    borderColor: "#E9B8B3",
    borderRadius: 8,
    backgroundColor: "#FBEAE8",
    padding: 10,
    color: "#B3261E",
  },
  deleteButton: {
    alignItems: "center",
    marginTop: 24,
    borderWidth: 1,
    borderColor: "#E9B8B3",
    borderRadius: 8,
    paddingVertical: 12,
  },
  deleteText: {
    fontSize: 16,
    color: "#B3261E",
  },
  disabled: {
    opacity: 0.5,
  },
});
