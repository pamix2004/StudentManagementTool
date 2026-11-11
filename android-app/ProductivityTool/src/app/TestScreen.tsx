import { Text, View, StyleSheet } from "react-native";
import Footer from "./components/footer";

export default function TestSCreen() {
  return (
    <View style={styles.container}>
      <Text>It is the test screen</Text>
      <Footer></Footer>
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
