import { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, Text, TextInput, View } from "react-native";
import { dialogStyles as styles } from "@/components/kanban/dialogStyles";
import { MAX_TITLE_LENGTH, MAX_WIP_LIMIT, MIN_WIP_LIMIT } from "@/lib/kanban";
import type { KanbanColumn } from "@/lib/types";

type Props = {
  // The column being edited, or null when a new column is added.
  column: KanbanColumn | null;
  // Saves the column and returns an error message, or null when it was saved.
  onSave: (title: string, wipLimit: number | null) => Promise<string | null>;
  onClose: () => void;
};

// Asks for the title and the optional WIP limit (the most cards the column should hold) of a column.
// Used both for adding a new column and for editing an existing one, then the fields start with its values.
export default function KanbanColumnDialog({ column, onSave, onClose }: Props) {
  let initialTitle = "";
  let initialWipLimit = "";
  let heading = "New column";
  let saveLabel = "Add";
  if (column !== null) {
    initialTitle = column.title;
    if (column.wipLimit !== null) {
      initialWipLimit = String(column.wipLimit);
    }
    heading = "Edit column";
    saveLabel = "Save";
  }

  const [title, setTitle] = useState(initialTitle);
  const [wipLimit, setWipLimit] = useState(initialWipLimit);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleAdd() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("The column needs a title.");
      return;
    }

    // An empty field means the column has no limit.
    let limit: number | null = null;
    if (wipLimit.trim() !== "") {
      limit = Number(wipLimit);
      if (!Number.isInteger(limit) || limit < MIN_WIP_LIMIT || limit > MAX_WIP_LIMIT) {
        setError(`The WIP limit has to be a whole number between ${MIN_WIP_LIMIT} and ${MAX_WIP_LIMIT}.`);
        return;
      }
    }

    setError(null);
    setIsSaving(true);

    const message = await onSave(trimmedTitle, limit);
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
            placeholder="Column title, e.g. In progress"
            placeholderTextColor="#A8998B"
            value={title}
            onChangeText={setTitle}
            maxLength={MAX_TITLE_LENGTH}
            editable={!isSaving}
            autoFocus
          />

          <Text style={styles.label}>
            WIP limit (optional, {MIN_WIP_LIMIT}–{MAX_WIP_LIMIT}). The column is highlighted when it has more cards.
          </Text>
          <TextInput
            style={styles.input}
            placeholder="No limit"
            placeholderTextColor="#A8998B"
            value={wipLimit}
            // Only digits are kept, so the field cannot contain a minus sign or a decimal point.
            onChangeText={(text) => setWipLimit(text.replace(/[^0-9]/g, ""))}
            keyboardType="number-pad"
            maxLength={2}
            editable={!isSaving}
          />

          {error && <Text style={styles.error}>{error}</Text>}

          <View style={styles.actions}>
            <Pressable style={[styles.cancelButton, isSaving && styles.disabled]} onPress={handleClose} disabled={isSaving}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={styles.saveButton} onPress={handleAdd} disabled={isSaving}>
              {isSaving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveText}>{saveLabel}</Text>}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
