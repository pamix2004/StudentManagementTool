import { Stack, router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import TitleDialog from "@/components/kanban/TitleDialog";
import { createKanbanBoard, deleteKanbanBoard, getKanbanBoards } from "@/lib/api/kanbanBoards";
import type { KanbanBoard } from "@/lib/types";

// The list of the user's kanban boards. Tapping a board opens it.
// New boards are created with the "+ New board" button, "Delete" on a board deletes it after a confirmation.
export default function KanbanScreen() {
  const insets = useSafeAreaInsets();
  const [boards, setBoards] = useState<KanbanBoard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // While true, the "New board" dialog is open.
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  // The board that is being deleted right now, it shows a spinner instead of "Delete" meanwhile.
  const [deletingBoardId, setDeletingBoardId] = useState<number | null>(null);

  async function loadBoards() {
    const result = await getKanbanBoards();
    if (result.ok) {
      setBoards(result.boards);
      setError(null);
    } else {
      setError(result.message);
    }
  }

  // Runs every time the screen is shown, also when coming back from a board, so a renamed board shows its new title.
  useFocusEffect(
    useCallback(() => {
      loadBoards().then(() => setIsLoading(false));
    }, []),
  );

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadBoards();
    setIsRefreshing(false);
  }

  async function handleRetry() {
    setIsLoading(true);
    await loadBoards();
    setIsLoading(false);
  }

  function openBoard(board: KanbanBoard) {
    router.push({ pathname: "/KanbanBoardScreen", params: { kanbanId: board.id, title: board.title } });
  }

  // Called by the "New board" dialog. Returns an error message, or null when the board was created (then the dialog closes).
  async function createBoard(title: string): Promise<string | null> {
    const result = await createKanbanBoard(title);
    if (!result.ok) {
      return result.message;
    }

    // The backend answers with the new board, so it can be shown and opened right away.
    setBoards((current) => {
      const updatedBoards: KanbanBoard[] = [];
      for (const board of current) {
        updatedBoards.push(board);
      }
      updatedBoards.push(result.board);
      return updatedBoards;
    });
    return null;
  }

  // The same native dialog as when deleting a column or a card.
  function confirmDeleteBoard(board: KanbanBoard) {
    Alert.alert(
      "Delete board",
      `Delete the board "${board.title}" with all of its columns and cards? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => deleteBoard(board.id) },
      ],
    );
  }

  // The board is removed from the list only after the backend deleted it.
  async function deleteBoard(boardId: number) {
    // Only one board is deleted at a time.
    if (deletingBoardId !== null) {
      return;
    }

    setDeletingBoardId(boardId);
    const result = await deleteKanbanBoard(boardId);
    setDeletingBoardId(null);

    if (!result.ok) {
      Alert.alert("Could not delete the board", result.message);
      return;
    }

    setBoards((current) => {
      const remainingBoards: KanbanBoard[] = [];
      for (const board of current) {
        if (board.id !== boardId) {
          remainingBoards.push(board);
        }
      }
      return remainingBoards;
    });
  }

  let countLabel: string;
  if (boards.length === 1) {
    countLabel = "1 board";
  } else {
    countLabel = `${boards.length} boards`;
  }

  let createDialog = null;
  if (isCreateDialogOpen) {
    createDialog = (
      <TitleDialog
        heading="New board"
        initialTitle=""
        saveLabel="Create"
        onSave={createBoard}
        onClose={() => setIsCreateDialogOpen(false)}
      />
    );
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: "Kanban boards" }} />

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color="#C2652A" />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.heading}>Could not load kanban boards</Text>
          <Text style={styles.message}>{error}</Text>
          <Pressable style={styles.button} onPress={handleRetry}>
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 16 }]}
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} colors={["#C2652A"]} />}
        >
          <View style={styles.toolbar}>
            <Text style={styles.count}>{countLabel}</Text>
            <Pressable style={styles.newBoardButton} onPress={() => setIsCreateDialogOpen(true)}>
              <Text style={styles.newBoardText}>+ New board</Text>
            </Pressable>
          </View>

          {boards.length === 0 && <Text style={styles.message}>No kanban boards yet. Create one to start planning your tasks.</Text>}

          {boards.map((board) => {
            const isDeleting = board.id === deletingBoardId;

            let deleteContent;
            if (isDeleting) {
              deleteContent = <ActivityIndicator size="small" color="#B3261E" />;
            } else {
              deleteContent = <Text style={styles.deleteText}>Delete</Text>;
            }

            return (
              <Pressable
                key={board.id}
                style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
                onPress={() => openBoard(board)}
                disabled={isDeleting}
              >
                <Text style={styles.cardTitle}>{board.title}</Text>
                {/* A tap on "Delete" is handled by this inner Pressable only, so it does not open the board. */}
                <Pressable
                  onPress={() => confirmDeleteBoard(board)}
                  disabled={deletingBoardId !== null}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete board ${board.title}`}
                >
                  {deleteContent}
                </Pressable>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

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
  newBoardButton: {
    borderRadius: 8,
    backgroundColor: "#C2652A",
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  newBoardText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  deleteText: {
    fontSize: 14,
    color: "#B3261E",
  },
});
