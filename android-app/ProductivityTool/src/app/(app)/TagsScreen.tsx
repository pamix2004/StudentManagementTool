import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createTag, deleteTag, getTags, updateTagName, type GetTagsResult } from "@/lib/api/tags";
import type { Tag } from "@/lib/types";

// Same limit as the backend.
const MAX_NAME_LENGTH = 255;

// The backend answers with tags sorted by name, new and renamed tags are put in the same order.
function byName(a: Tag, b: Tag) {
  return a.name.localeCompare(b.name);
}

// Lets the user create, rename and delete the tags that can be attached to notes, Kanban cards and calendar events.
export default function TagsScreen() {
  const insets = useSafeAreaInsets();

  const [tags, setTags] = useState<Tag[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // The tag whose name is being edited, null when no tag is edited.
  const [editedTagId, setEditedTagId] = useState<number | null>(null);
  const [editedName, setEditedName] = useState("");
  // The tag that is being renamed or deleted right now, so only one such request runs at a time.
  const [busyTagId, setBusyTagId] = useState<number | null>(null);
  // Error of the last rename or delete, shown above the list.
  const [listError, setListError] = useState<string | null>(null);

  function showLoadedTags(result: GetTagsResult) {
    if (result.ok) {
      setTags([...result.tags].sort(byName));
      setLoadError(null);
    } else {
      setLoadError(result.message);
    }
  }

  async function loadTags() {
    showLoadedTags(await getTags());
  }

  useEffect(() => {
    getTags().then((result) => {
      showLoadedTags(result);
      setIsLoading(false);
    });
  }, []);

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadTags();
    setIsRefreshing(false);
  }

  async function handleRetry() {
    setIsLoading(true);
    await loadTags();
    setIsLoading(false);
  }

  async function handleCreate() {
    const name = newName.trim();
    if (!name) {
      setCreateError("Please enter a name for the tag.");
      return;
    }

    setCreateError(null);
    setIsCreating(true);
    const result = await createTag(name);
    setIsCreating(false);

    if (!result.ok) {
      setCreateError(result.message);
      return;
    }

    setTags((current) => [...current, result.tag].sort(byName));
    setNewName("");
  }

  function startEditing(tag: Tag) {
    setEditedTagId(tag.id);
    setEditedName(tag.name);
    setListError(null);
  }

  function stopEditing() {
    setEditedTagId(null);
    setEditedName("");
  }

  async function handleRename(tag: Tag) {
    const name = editedName.trim();
    if (!name) {
      setListError("The tag needs a name.");
      return;
    }
    if (name === tag.name) {
      stopEditing();
      return;
    }

    setListError(null);
    setBusyTagId(tag.id);
    const result = await updateTagName(tag.id, name);
    setBusyTagId(null);

    if (!result.ok) {
      setListError(result.message);
      return;
    }

    const saved = result.tag;
    setTags((current) => current.map((item) => (item.id === saved.id ? saved : item)).sort(byName));
    stopEditing();
  }

  // Deleting removes the tag from every note, card and event, so the user is asked first.
  function confirmDelete(tag: Tag) {
    Alert.alert(
      "Delete tag",
      `Delete the tag "${tag.name}"? It will be removed from all notes, Kanban cards and calendar events.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => handleDelete(tag) },
      ],
    );
  }

  async function handleDelete(tag: Tag) {
    setListError(null);
    setBusyTagId(tag.id);
    const result = await deleteTag(tag.id);
    setBusyTagId(null);

    if (!result.ok) {
      setListError(result.message);
      return;
    }

    setTags((current) => current.filter((item) => item.id !== tag.id));
    if (editedTagId === tag.id) {
      stopEditing();
    }
  }

  function renderTag(tag: Tag) {
    const isBusy = busyTagId === tag.id;
    // While one tag is renamed or deleted, the buttons of all tags are disabled.
    const isDisabled = busyTagId !== null;

    if (editedTagId === tag.id) {
      return (
        <View key={tag.id} style={styles.row}>
          <TextInput
            style={[styles.input, styles.rowInput]}
            value={editedName}
            onChangeText={setEditedName}
            maxLength={MAX_NAME_LENGTH}
            editable={!isBusy}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={() => handleRename(tag)}
          />
          {isBusy ? (
            <ActivityIndicator color="#C2652A" />
          ) : (
            <>
              <Pressable onPress={() => handleRename(tag)} disabled={isDisabled} hitSlop={8}>
                <Text style={[styles.action, styles.actionPrimary]}>Save</Text>
              </Pressable>
              <Pressable onPress={stopEditing} disabled={isDisabled} hitSlop={8}>
                <Text style={styles.action}>Cancel</Text>
              </Pressable>
            </>
          )}
        </View>
      );
    }

    return (
      <View key={tag.id} style={[styles.row, isDisabled && !isBusy && styles.disabled]}>
        <Text style={styles.tagName} numberOfLines={2}>
          {tag.name}
        </Text>
        {isBusy ? (
          <ActivityIndicator color="#C2652A" />
        ) : (
          <>
            <Pressable onPress={() => startEditing(tag)} disabled={isDisabled} hitSlop={8}>
              <Text style={styles.action}>Rename</Text>
            </Pressable>
            <Pressable onPress={() => confirmDelete(tag)} disabled={isDisabled} hitSlop={8}>
              <Text style={[styles.action, styles.actionDanger]}>Delete</Text>
            </Pressable>
          </>
        )}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "Tags" }} />

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color="#C2652A" />
        </View>
      ) : loadError ? (
        <View style={styles.centered}>
          <Text style={styles.heading}>Could not load tags</Text>
          <Text style={styles.message}>{loadError}</Text>
          <Pressable style={styles.button} onPress={handleRetry}>
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} colors={["#C2652A"]} />}
        >
          <View style={styles.createRow}>
            <TextInput
              style={[styles.input, styles.rowInput]}
              placeholder="New tag name"
              placeholderTextColor="#A8998B"
              value={newName}
              onChangeText={setNewName}
              maxLength={MAX_NAME_LENGTH}
              editable={!isCreating}
              returnKeyType="done"
              onSubmitEditing={handleCreate}
            />
            <Pressable
              style={[styles.button, isCreating && styles.disabled]}
              onPress={handleCreate}
              disabled={isCreating}
            >
              {isCreating ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>Add</Text>
              )}
            </Pressable>
          </View>

          {createError && <Text style={styles.error}>{createError}</Text>}
          {listError && <Text style={styles.error}>{listError}</Text>}

          {tags.length === 0 ? (
            <Text style={styles.message}>You have no tags yet.</Text>
          ) : (
            <View style={styles.list}>{tags.map(renderTag)}</View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FBF7F2",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  heading: {
    fontSize: 22,
    fontWeight: "700",
    color: "#3D2E22",
  },
  message: {
    fontSize: 16,
    color: "#7A6A5C",
    textAlign: "center",
  },
  content: {
    padding: 16,
    gap: 12,
  },
  createRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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
  rowInput: {
    flex: 1,
  },
  error: {
    borderWidth: 1,
    borderColor: "#E9B8B3",
    borderRadius: 8,
    backgroundColor: "#FBEAE8",
    padding: 10,
    color: "#B3261E",
  },
  button: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#C2652A",
    paddingVertical: 12,
    paddingHorizontal: 20,
    minWidth: 72,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  list: {
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 56,
  },
  tagName: {
    flex: 1,
    fontSize: 16,
    color: "#3D2E22",
  },
  action: {
    fontSize: 15,
    color: "#C2652A",
  },
  actionPrimary: {
    fontWeight: "700",
  },
  actionDanger: {
    color: "#B3261E",
  },
  disabled: {
    opacity: 0.5,
  },
});
