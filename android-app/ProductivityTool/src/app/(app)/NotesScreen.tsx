import { Text, View, StyleSheet } from "react-native";

export default function NotesScreen() {
  return (
    <View style={styles.container}>
      <Text>Notes screen</Text>  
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
