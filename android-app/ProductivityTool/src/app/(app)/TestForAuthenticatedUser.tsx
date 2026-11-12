import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { fetchApi } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";

type Result = {
  status: number;
  body: string;
};

export default function TestForAuthenticatedUserScreen() {
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchApi(`${API_URL}/core-service/testForAuthenticatedUsers`)
      .then(async (response) => setResult({ status: response.status, body: await response.text() }))
      .catch((err) => setError(String(err)));
  }, []);

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.heading}>Could not reach the server</Text>
        <Text style={styles.body}>{error}</Text>
      </View>
    );
  }

  if (!result) {
    return (
      <View style={styles.container}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Status Code: {result.status}</Text>
      <Text style={styles.subheading}>Response Body:</Text>
      <Text style={styles.body}>{result.body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    gap: 8,
    backgroundColor: "#FBF7F2",
  },
  heading: {
    fontSize: 22,
    fontWeight: "700",
    color: "#3D2E22",
  },
  subheading: {
    fontSize: 16,
    fontWeight: "600",
    color: "#3D2E22",
  },
  body: {
    fontSize: 16,
    color: "#3D2E22",
  },
});
