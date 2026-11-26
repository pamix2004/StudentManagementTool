import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import FlashcardForm from "@/components/flashcards/FlashcardForm";
import LearnFlashcards from "@/components/flashcards/LearnFlashcards";
import TitleDialog from "@/components/kanban/TitleDialog";
import { renameDeck } from "@/lib/api/decks";
import {
  createFlashcard,
  deleteFlashcard,
  getFlashcards,
  updateFlashcard,
  type GetFlashcardsResult,
} from "@/lib/api/flashcards";
import type { Flashcard } from "@/lib/types";

// Which dialog or form is open on top of the list. Only one can be open at a time.
type OpenDialog =
  | { type: "renameDeck" }
  | { type: "newFlashcard" }
  | { type: "editFlashcard"; flashcard: Flashcard }
  | { type: "learn" }
  | null;

// One deck with its flashcards. Flashcards are added with "+ New flashcard", tapping one opens it for editing
// (and deleting), "Start learning" opens the learning session.
export default function FlashcardsScreen() {
  // The title is passed by the list of decks, so the header shows it while the flashcards are still loading.
  const params = useLocalSearchParams<{ deckId: string; deckTitle?: string }>();
  const deckId = Number(params.deckId);
  let initialTitle = "";
  if (params.deckTitle !== undefined) {
    initialTitle = params.deckTitle;
  }

  const insets = useSafeAreaInsets();
  const [deckTitle, setDeckTitle] = useState(initialTitle);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);

  function showLoadedFlashcards(result: GetFlashcardsResult) {
    if (result.ok) {
      setFlashcards(result.flashcards);
      setError(null);
    } else {
      setError(result.message);
    }
  }

  async function loadFlashcards() {
    showLoadedFlashcards(await getFlashcards(deckId));
  }

  // Loaded once when the screen opens. deckId comes from the route and does not change while the screen is shown.
  useEffect(() => {
    getFlashcards(deckId).then((result) => {
      showLoadedFlashcards(result);
      setIsLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadFlashcards();
    setIsRefreshing(false);
  }

  async function handleRetry() {
    setIsLoading(true);
    await loadFlashcards();
    setIsLoading(false);
  }

  function closeDialog() {
    setOpenDialog(null);
  }

  // Puts the flashcard returned by the backend in place of the old one with the same id.
  function replaceFlashcard(saved: Flashcard) {
    setFlashcards((current) => {
      const updated: Flashcard[] = [];
      for (const flashcard of current) {
        if (flashcard.id === saved.id) {
          updated.push(saved);
        } else {
          updated.push(flashcard);
        }
      }
      return updated;
    });
  }

  // The functions below are called by the dialogs. Each returns an error message, or null on success.

  async function handleRenameDeck(title: string): Promise<string | null> {
    const result = await renameDeck(deckId, title);
    if (!result.ok) {
      return result.message;
    }
    setDeckTitle(result.deck.title);
    return null;
  }

  async function handleCreateFlashcard(front: string, back: string): Promise<string | null> {
    const result = await createFlashcard(deckId, front, back);
    if (!result.ok) {
      return result.message;
    }

    setFlashcards((current) => {
      const updated: Flashcard[] = [];
      for (const flashcard of current) {
        updated.push(flashcard);
      }
      updated.push(result.flashcard);
      return updated;
    });
    return null;
  }

  async function handleUpdateFlashcard(flashcardId: number, front: string, back: string): Promise<string | null> {
    const result = await updateFlashcard(deckId, flashcardId, front, back);
    if (!result.ok) {
      return result.message;
    }
    replaceFlashcard(result.flashcard);
    return null;
  }

  async function handleDeleteFlashcard(flashcardId: number): Promise<string | null> {
    const result = await deleteFlashcard(deckId, flashcardId);
    if (!result.ok) {
      return result.message;
    }

    setFlashcards((current) => {
      const remaining: Flashcard[] = [];
      for (const flashcard of current) {
        if (flashcard.id !== flashcardId) {
          remaining.push(flashcard);
        }
      }
      return remaining;
    });
    return null;
  }

  // Mounted only while open, so every form starts with fresh values.
  let dialog = null;
  if (openDialog !== null) {
    if (openDialog.type === "renameDeck") {
      dialog = <TitleDialog heading="Rename deck" initialTitle={deckTitle} onSave={handleRenameDeck} onClose={closeDialog} />;
    } else if (openDialog.type === "newFlashcard") {
      dialog = (
        <FlashcardForm
          heading="New flashcard"
          saveLabel="Add"
          initialFront=""
          initialBack=""
          onSave={handleCreateFlashcard}
          onDelete={null}
          onClose={closeDialog}
        />
      );
    } else if (openDialog.type === "editFlashcard") {
      const edited = openDialog.flashcard;
      dialog = (
        <FlashcardForm
          heading="Edit flashcard"
          saveLabel="Save"
          initialFront={edited.front}
          initialBack={edited.back}
          onSave={(front, back) => handleUpdateFlashcard(edited.id, front, back)}
          onDelete={() => handleDeleteFlashcard(edited.id)}
          onClose={closeDialog}
        />
      );
    } else {
      dialog = (
        <LearnFlashcards
          deckTitle={deckTitle}
          flashcards={flashcards}
          onAnswerSaved={replaceFlashcard}
          onClose={closeDialog}
        />
      );
    }
  }

  let headerTitle = "Flashcards";
  if (deckTitle !== "") {
    headerTitle = deckTitle;
  }

  let content;
  if (isLoading) {
    content = (
      <View style={styles.centered}>
        <ActivityIndicator color="#C2652A" />
      </View>
    );
  } else if (error !== null) {
    content = (
      <View style={styles.centered}>
        <Text style={styles.heading}>Could not load flashcards</Text>
        <Text style={styles.message}>{error}</Text>
        <Pressable style={styles.button} onPress={handleRetry}>
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      </View>
    );
  } else {
    let countLabel: string;
    if (flashcards.length === 1) {
      countLabel = "1 flashcard";
    } else {
      countLabel = `${flashcards.length} flashcards`;
    }

    // Learning needs at least one flashcard.
    let learnSection;
    if (flashcards.length === 0) {
      learnSection = <Text style={styles.message}>No flashcards yet. Add the first one to start learning.</Text>;
    } else {
      learnSection = (
        <Pressable style={styles.button} onPress={() => setOpenDialog({ type: "learn" })}>
          <Text style={styles.buttonText}>Start learning</Text>
        </Pressable>
      );
    }

    content = (
      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 16 }]}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} colors={["#C2652A"]} />}
      >
        <View style={styles.toolbar}>
          <Text style={styles.count}>{countLabel}</Text>
          <View style={styles.toolbarButtons}>
            <Pressable style={styles.smallButton} onPress={() => setOpenDialog({ type: "renameDeck" })}>
              <Text style={styles.smallButtonText}>Rename</Text>
            </Pressable>
            <Pressable style={styles.newButton} onPress={() => setOpenDialog({ type: "newFlashcard" })}>
              <Text style={styles.newButtonText}>+ New flashcard</Text>
            </Pressable>
          </View>
        </View>

        {learnSection}

        {flashcards.map((flashcard) => {
          return (
            <Pressable
              key={flashcard.id}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => setOpenDialog({ type: "editFlashcard", flashcard: flashcard })}
              accessibilityRole="button"
              accessibilityHint="Opens the flashcard for editing"
            >
              <Text style={styles.front} numberOfLines={3}>
                {flashcard.front}
              </Text>
              <Text style={styles.back} numberOfLines={3}>
                {flashcard.back}
              </Text>
              <View style={styles.counters}>
                <Text style={styles.correctCounter}>✓ {flashcard.correctAnswers} correct</Text>
                <Text style={styles.incorrectCounter}>✗ {flashcard.incorrectAnswers} incorrect</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: headerTitle }} />
      {content}
      {dialog}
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
    textAlign: "center",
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
  toolbar: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  toolbarButtons: {
    flexDirection: "row",
    gap: 8,
  },
  count: {
    fontSize: 15,
    color: "#7A6A5C",
  },
  smallButton: {
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  smallButtonText: {
    fontSize: 15,
    color: "#3D2E22",
  },
  newButton: {
    borderRadius: 8,
    backgroundColor: "#C2652A",
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  newButtonText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  card: {
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    padding: 16,
    gap: 6,
  },
  cardPressed: {
    borderColor: "#C2652A",
  },
  front: {
    fontSize: 17,
    fontWeight: "700",
    color: "#3D2E22",
  },
  back: {
    fontSize: 15,
    color: "#7A6A5C",
  },
  counters: {
    flexDirection: "row",
    gap: 16,
    marginTop: 4,
  },
  correctCounter: {
    fontSize: 13,
    color: "#2E7D32",
  },
  incorrectCounter: {
    fontSize: 13,
    color: "#B3261E",
  },
});
