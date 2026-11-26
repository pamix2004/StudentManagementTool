import { Stack } from "expo-router";
import { generateKeyBetween } from "fractional-indexing";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedRef } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Sortable, { type SortableGridDragEndParams } from "react-native-sortables";
import NoteForm from "@/components/NoteForm";
import TagFilter from "@/components/TagFilter";
import {
  addTagToNote,
  createNote,
  deleteNote,
  getNotes,
  removeTagFromNote,
  updateNoteBody,
  updateNoteTitle,
  updateNotePosition,
  type SaveNoteResult,
} from "@/lib/api/notes";
import { matchesTagFilter } from "@/lib/tagFilter";
import type { Note } from "@/lib/types";

// Fractional index keys must be compared by code point, localeCompare would break the order.
function byPosition(a: Note, b: Note) {
  if (a.position < b.position) return -1;
  if (a.position > b.position) return 1;
  return 0;
}

export default function NotesScreen() {
  const insets = useSafeAreaInsets();
  // Given to the sortable list, so it can scroll the screen when a note is dragged close to the top or bottom edge.
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  // Always kept sorted by position.
  const [notes, setNotes] = useState<Note[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  // Tags chosen in the tag filter. Empty means all notes are shown.
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  // Notes hidden by the tag filter stay in `notes`, so they keep their positions and come back
  // unchanged when the filter is cleared. Only the visible notes are given to the sortable list.
  const visibleNotes: Note[] = [];
  for (const note of notes) {
    if (matchesTagFilter(note.tags, selectedTagIds)) {
      visibleNotes.push(note);
    }
  }

  const [isFormOpen, setIsFormOpen] = useState(false);
  // The note opened in the form, null while a new note is being created.
  const [editedNote, setEditedNote] = useState<Note | null>(null);
  // The form gets the note from the list, so tags added or removed in the form are shown right away.
  const openedNote = editedNote ? (notes.find((note) => note.id === editedNote.id) ?? editedNote) : null;

  async function loadNotes() {
    const result = await getNotes();
    if (result.ok) {
      setNotes([...result.notes].sort(byPosition));
      setError(null);
      setOrderError(null);
    } else {
      setError(result.message);
    }
  }

  useEffect(() => {
    loadNotes().then(() => setIsLoading(false));
  }, []);

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadNotes();
    setIsRefreshing(false);
  }

  async function handleRetry() {
    setIsLoading(true);
    await loadNotes();
    setIsLoading(false);
  }

  function openForm(note: Note | null) {
    setEditedNote(note);
    setIsFormOpen(true);
  }

  // Called by the form. Returns an error message, or null when the note was saved.
  function handleSave(title: string, body: string): Promise<string | null> {
    if (editedNote) {
      return saveChanges(editedNote, title, body);
    }
    return addNote(title, body);
  }

  async function addNote(title: string, body: string): Promise<string | null> {
    // A new note goes to the top of the list, so its key has to sort before the current first note.
    const position = generateKeyBetween(null, notes[0]?.position ?? null);

    const result = await createNote(title, body, position);
    if (!result.ok) {
      return result.message;
    }

    setNotes((current) => [...current, result.note].sort(byPosition));
    return null;
  }

  // The backend has one endpoint for the title and one for the body, only the changed ones are called.
  async function saveChanges(note: Note, title: string, body: string): Promise<string | null> {
    if (title !== note.title) {
      const result = await updateNoteTitle(note.id, title);
      if (!result.ok) {
        return result.message;
      }
      replaceNoteText(result.note);
    }

    if (body !== note.body) {
      const result = await updateNoteBody(note.id, body);
      if (!result.ok) {
        return result.message;
      }
      replaceNoteText(result.note);
    }

    return null;
  }

  // Only title and body are taken from the answer, so a position changed by a drag in the meantime is kept.
  function replaceNoteText(saved: Note) {
    setNotes((current) =>
      current.map((note) => (note.id === saved.id ? { ...note, title: saved.title, body: saved.body } : note)),
    );
  }

  async function handleAddTag(tagId: number): Promise<string | null> {
    if (!editedNote) return null;
    return applySavedTags(await addTagToNote(editedNote.id, tagId));
  }

  async function handleRemoveTag(tagId: number): Promise<string | null> {
    if (!editedNote) return null;
    return applySavedTags(await removeTagFromNote(editedNote.id, tagId));
  }

  // Called by the form after the user confirmed. Returns an error message, or null when the note was deleted.
  async function handleDelete(): Promise<string | null> {
    if (editedNote === null) return null;
    const deletedId = editedNote.id;

    const result = await deleteNote(deletedId);
    if (!result.ok) {
      return result.message;
    }

    setNotes((current) => {
      const remainingNotes: Note[] = [];
      for (const note of current) {
        if (note.id !== deletedId) {
          remainingNotes.push(note);
        }
      }
      return remainingNotes;
    });
    // Closes the form, it would otherwise show a note that no longer exists.
    setIsFormOpen(false);
    setEditedNote(null);
    return null;
  }

  // Only the tags are taken from the answer, so text typed in the form and a new position are kept.
  function applySavedTags(result: SaveNoteResult): string | null {
    if (!result.ok) {
      return result.message;
    }
    const saved = result.note;
    setNotes((current) => current.map((note) => (note.id === saved.id ? { ...note, tags: saved.tags } : note)));
    return null;
  }

  // Called when a dragged note is dropped. data is the list of visible notes in their new order.
  function handleDragEnd({ fromIndex, toIndex, data }: SortableGridDragEndParams<Note>) {
    if (fromIndex === toIndex) return;

    // Only the dragged note gets a new key, placed between its new neighbours.
    const dragged = data[toIndex];
    const before = data[toIndex - 1]?.position ?? null;
    const after = data[toIndex + 1]?.position ?? null;
    const newPosition = generateKeyBetween(before, after);

    // Show the new order right away and save it in the background. data only has the visible notes,
    // so the full list is updated instead: only the dragged note changes, sorting puts it at its new place.
    setNotes((current) => {
      const updatedNotes: Note[] = [];
      for (const note of current) {
        if (note.id === dragged.id) {
          updatedNotes.push({ ...note, position: newPosition });
        } else {
          updatedNotes.push(note);
        }
      }
      updatedNotes.sort(byPosition);
      return updatedNotes;
    });
    setOrderError(null);
    saveNotePosition(dragged.id, dragged.position, newPosition);
  }

  async function saveNotePosition(noteId: number, oldPosition: string, newPosition: string) {
    const result = await updateNotePosition(noteId, newPosition);
    if (result.ok) return;

    setOrderError(result.message);
    // Move the note back, unless it has been dragged again while this request was running.
    setNotes((current) =>
      current
        .map((note) => (note.id === noteId && note.position === newPosition ? { ...note, position: oldPosition } : note))
        .sort(byPosition),
    );
  }

  let emptyMessage = null;
  if (notes.length === 0) {
    emptyMessage = <Text style={styles.message}>You have no notes yet.</Text>;
  } else if (visibleNotes.length === 0) {
    emptyMessage = <Text style={styles.message}>No notes have the selected tags.</Text>;
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "Notes" }} />

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color="#C2652A" />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.heading}>Could not load notes</Text>
          <Text style={styles.message}>{error}</Text>
          <Pressable style={styles.button} onPress={handleRetry}>
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <Animated.ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 16 }]}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} colors={["#C2652A"]} />}
        >
          <Pressable style={styles.button} onPress={() => openForm(null)}>
            <Text style={styles.buttonText}>New note</Text>
          </Pressable>

          {orderError && <Text style={styles.error}>{orderError} The note was moved back to its previous place.</Text>}

          <TagFilter
            selectedTagIds={selectedTagIds}
            onChange={setSelectedTagIds}
            shownCount={visibleNotes.length}
            totalCount={notes.length}
            itemName="notes"
          />

          {emptyMessage}

          {/* Holding a note for a moment picks it up for dragging, a short tap opens it. */}
          <Sortable.Grid
            columns={1}
            rowGap={12}
            data={visibleNotes}
            keyExtractor={(note) => String(note.id)}
            scrollableRef={scrollRef}
            onDragEnd={handleDragEnd}
            renderItem={({ item }) => (
              <Sortable.Touchable style={styles.card} onTap={() => openForm(item)}>
                <Text style={styles.cardTitle} numberOfLines={2}>
                  {item.title}
                </Text>

                {item.body !== "" && (
                  <Text style={styles.cardBody} numberOfLines={4}>
                    {item.body}
                  </Text>
                )}

                {item.tags.length > 0 && (
                  <View style={styles.tags}>
                    {item.tags.map((tag) => (
                      <Text key={tag.id} style={styles.tag}>
                        {tag.name}
                      </Text>
                    ))}
                  </View>
                )}
              </Sortable.Touchable>
            )}
          />
        </Animated.ScrollView>
      )}

      {/* Mounted only while open, so the form always starts with the values of the note it was opened for. */}
      {isFormOpen && (
        <NoteForm
          note={openedNote}
          onSave={handleSave}
          onAddTag={handleAddTag}
          onRemoveTag={handleRemoveTag}
          onDelete={handleDelete}
          onClose={() => setIsFormOpen(false)}
        />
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
  list: {
    padding: 16,
    gap: 12,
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
    borderRadius: 8,
    backgroundColor: "#C2652A",
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  card: {
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    padding: 12,
    gap: 6,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#3D2E22",
  },
  cardBody: {
    fontSize: 15,
    color: "#3D2E22",
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 2,
  },
  tag: {
    borderRadius: 12,
    backgroundColor: "#F3E4D6",
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 13,
    color: "#7A4A26",
    overflow: "hidden",
  },
});
