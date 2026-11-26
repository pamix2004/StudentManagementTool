import { Stack, router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import TitleDialog from "@/components/kanban/TitleDialog";
import { createDeck, deleteDeck, getDecks } from "@/lib/api/decks";
import type { Deck } from "@/lib/types";

// The list of the user's flashcard decks. Tapping a deck opens its flashcards.
// New decks are created with the "+ New deck" button, "Delete" on a deck deletes it after a confirmation.
export default function FlashcardDecksScreen() {
  const insets = useSafeAreaInsets();
  const [decks, setDecks] = useState<Deck[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // While true, the "New deck" dialog is open.
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  // The deck that is being deleted right now, it shows a spinner instead of "Delete" meanwhile.
  const [deletingDeckId, setDeletingDeckId] = useState<number | null>(null);

  async function loadDecks() {
    const result = await getDecks();
    if (result.ok) {
      setDecks(result.decks);
      setError(null);
    } else {
      setError(result.message);
    }
  }

  // Runs every time the screen is shown, also when coming back from a deck, so a renamed deck shows its new title.
  useFocusEffect(
    useCallback(() => {
      loadDecks().then(() => setIsLoading(false));
    }, []),
  );

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadDecks();
    setIsRefreshing(false);
  }

  async function handleRetry() {
    setIsLoading(true);
    await loadDecks();
    setIsLoading(false);
  }

  function openDeck(deck: Deck) {
    router.push({ pathname: "/Flashcards/FlashcardsScreen", params: { deckId: deck.id, deckTitle: deck.title } });
  }

  // Called by the "New deck" dialog. Returns an error message, or null when the deck was created (then the dialog closes).
  async function handleCreateDeck(title: string): Promise<string | null> {
    const result = await createDeck(title);
    if (!result.ok) {
      return result.message;
    }

    setDecks((current) => {
      const updatedDecks: Deck[] = [];
      for (const deck of current) {
        updatedDecks.push(deck);
      }
      updatedDecks.push(result.deck);
      return updatedDecks;
    });
    return null;
  }

  function confirmDeleteDeck(deck: Deck) {
    Alert.alert("Delete deck", `Delete the deck "${deck.title}" with all of its flashcards? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => handleDeleteDeck(deck.id) },
    ]);
  }

  // The deck is removed from the list only after the backend deleted it.
  async function handleDeleteDeck(deckId: number) {
    // Only one deck is deleted at a time.
    if (deletingDeckId !== null) {
      return;
    }

    setDeletingDeckId(deckId);
    const result = await deleteDeck(deckId);
    setDeletingDeckId(null);

    if (!result.ok) {
      Alert.alert("Could not delete the deck", result.message);
      return;
    }

    setDecks((current) => {
      const remainingDecks: Deck[] = [];
      for (const deck of current) {
        if (deck.id !== deckId) {
          remainingDecks.push(deck);
        }
      }
      return remainingDecks;
    });
  }

  let countLabel: string;
  if (decks.length === 1) {
    countLabel = "1 deck";
  } else {
    countLabel = `${decks.length} decks`;
  }

  let createDialog = null;
  if (isCreateDialogOpen) {
    createDialog = (
      <TitleDialog
        heading="New deck"
        initialTitle=""
        saveLabel="Create"
        onSave={handleCreateDeck}
        onClose={() => setIsCreateDialogOpen(false)}
      />
    );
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
        <Text style={styles.heading}>Could not load decks</Text>
        <Text style={styles.message}>{error}</Text>
        <Pressable style={styles.button} onPress={handleRetry}>
          <Text style={styles.buttonText}>Try again</Text>
        </Pressable>
      </View>
    );
  } else {
    let emptyMessage = null;
    if (decks.length === 0) {
      emptyMessage = <Text style={styles.message}>No decks yet. Create one and add flashcards to start learning.</Text>;
    }

    content = (
      <ScrollView
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 16 }]}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} colors={["#C2652A"]} />}
      >
        <View style={styles.toolbar}>
          <Text style={styles.count}>{countLabel}</Text>
          <Pressable style={styles.newDeckButton} onPress={() => setIsCreateDialogOpen(true)}>
            <Text style={styles.newDeckText}>+ New deck</Text>
          </Pressable>
        </View>

        {emptyMessage}

        {decks.map((deck) => {
          const isDeleting = deck.id === deletingDeckId;

          let deleteContent;
          if (isDeleting) {
            deleteContent = <ActivityIndicator size="small" color="#B3261E" />;
          } else {
            deleteContent = <Text style={styles.deleteText}>Delete</Text>;
          }

          return (
            <Pressable
              key={deck.id}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => openDeck(deck)}
              disabled={isDeleting}
            >
              <Text style={styles.cardTitle}>{deck.title}</Text>
              {/* A tap on "Delete" is handled by this inner Pressable only, so it does not open the deck. */}
              <Pressable
                onPress={() => confirmDeleteDeck(deck)}
                disabled={deletingDeckId !== null}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Delete deck ${deck.title}`}
              >
                {deleteContent}
              </Pressable>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "Flashcard decks" }} />
      {content}
      {/* Mounted only while open, so the title field starts empty every time. */}
      {createDialog}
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
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    padding: 16,
    gap: 12,
  },
  cardPressed: {
    borderColor: "#C2652A",
  },
  cardTitle: {
    flex: 1,
    fontSize: 17,
    fontWeight: "700",
    color: "#3D2E22",
  },
  chevron: {
    fontSize: 24,
    color: "#C2652A",
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  count: {
    fontSize: 15,
    color: "#7A6A5C",
  },
  newDeckButton: {
    borderRadius: 8,
    backgroundColor: "#C2652A",
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  newDeckText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  deleteText: {
    fontSize: 14,
    color: "#B3261E",
  },
});
