import { Text, View, StyleSheet } from "react-native";

export default function FlashCardScreen() {
  return (
    <View style={styles.container}>
      <Text>Flashcard screen</Text>  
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
