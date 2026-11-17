import { Stack, router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { getKanbanBoards } from "@/lib/api/kanbanBoards";
import type { KanbanBoard } from "@/lib/types";

// The list of the user's kanban boards. Tapping a board opens it.
export default function KanbanScreen() {
  const insets = useSafeAreaInsets();
  const [boards, setBoards] = useState<KanbanBoard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
          {boards.length === 0 && <Text style={styles.message}>No kanban boards yet.</Text>}

          {boards.map((board) => (
            <Pressable
              key={board.id}
              style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
              onPress={() => openBoard(board)}
            >
              <Text style={styles.cardTitle}>{board.title}</Text>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          ))}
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
});
