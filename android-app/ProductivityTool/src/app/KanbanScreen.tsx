import { Text, View, StyleSheet } from "react-native";

export default function KanbanScreen() {
  return (
    <View style={styles.container}>
      <Text>Kanban screen</Text>  
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
