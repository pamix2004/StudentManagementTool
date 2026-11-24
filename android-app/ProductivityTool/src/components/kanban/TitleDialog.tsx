import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, Text, TextInput, View } from "react-native";
import { dialogStyles as styles } from "@/components/kanban/dialogStyles";
import { MAX_TITLE_LENGTH } from "@/lib/kanban";

type Props = {
  // e.g. "Rename board".
  heading: string;
  initialTitle: string;
  // Saves the trimmed title and returns an error message, or null when it was saved.
  onSave: (title: string) => Promise<string | null>;
  onClose: () => void;
  // Text of the confirm button, "Save" when not given.
  saveLabel?: string;
};

// Small dialog with a single text field, used to create a board and to rename the board and its columns.
export default function TitleDialog({ heading, initialTitle, onSave, onClose, saveLabel }: Props) {
  let buttonLabel = "Save";
  if (saveLabel !== undefined) {
    buttonLabel = saveLabel;
  }

  const [title, setTitle] = useState(initialTitle);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("Please enter a title.");
      return;
    }

    // Nothing changed, so there is no need to call the backend.
    if (trimmedTitle === initialTitle) {
      onClose();
      return;
    }

    setError(null);
    setIsSaving(true);

    const message = await onSave(trimmedTitle);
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
    <Modal visible transparent animationType="fade" onRequestClose={handleClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <View style={styles.dialog}>
          <Text style={styles.heading}>{heading}</Text>

          <TextInput
            style={styles.input}
            placeholder="Title"
            placeholderTextColor="#A8998B"
            value={title}
            onChangeText={setTitle}
            maxLength={MAX_TITLE_LENGTH}
            editable={!isSaving}
            autoFocus
            selectTextOnFocus
            returnKeyType="done"
            onSubmitEditing={handleSave}
          />

          {error && <Text style={styles.error}>{error}</Text>}

          <View style={styles.actions}>
            <Pressable style={[styles.cancelButton, isSaving && styles.disabled]} onPress={handleClose} disabled={isSaving}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.saveButton} onPress={handleSave} disabled={isSaving}>
              {isSaving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveText}>{buttonLabel}</Text>}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
