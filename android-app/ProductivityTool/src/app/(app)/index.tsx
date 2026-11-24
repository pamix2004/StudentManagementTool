import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { clearSession } from "@/lib/session";

export default function Index() {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Menu</Text>

      <Link href="/KanbanScreen" style={styles.link}>Kanban</Link>
      <Link href="/NotesScreen" style={styles.link}>Notes</Link>
      <Link href="/TagsScreen" style={styles.link}>Tags</Link>
      <Link href="/CalendarScreen" style={styles.link}>Calendar</Link>
      <Link href="/FlashcardDecksScreen" style={styles.link}>Flashcards</Link>
      <Link href="/PomodoroScreen" style={styles.link}>Pomodoro</Link>
      <Link href="/test" style={styles.link}>Test</Link>
      <Link href="/TestForAuthenticatedUser" style={styles.link}>Test for authenticated user</Link>

      <Pressable onPress={clearSession}>
        <Text style={styles.link}>Log out</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    backgroundColor: "#FBF7F2",
  },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#3D2E22",
    marginBottom: 8,
  },
  link: {
    fontSize: 18,
    color: "#C2652A",
    textDecorationLine: "underline",
  },
});
