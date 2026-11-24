import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput } from "react-native";
import { register } from "@/lib/api/auth";

export default function RegisterScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // The email address the account was created for, set after a successful registration.
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);

  async function handleRegister() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    const result = await register(trimmedEmail, password);
    setIsSubmitting(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }

    setRegisteredEmail(trimmedEmail);
  }

  // The register screen is normally opened from the login screen, so going back shows it again.
  function goToLogin() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/login");
    }
  }

  if (registeredEmail !== null) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
        <Text style={styles.heading}>Check your email</Text>
        <Text style={styles.success}>
          Account created for <Text style={styles.bold}>{registeredEmail}</Text>. Please activate it using the link sent to
          your email address, then log in.
        </Text>

        <Pressable style={styles.button} onPress={goToLogin}>
          <Text style={styles.buttonText}>Go to log in</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.heading}>Create an account</Text>

      <TextInput
        style={styles.input}
        placeholder="Email"
        placeholderTextColor="#A8998B"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        returnKeyType="next"
        editable={!isSubmitting}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#A8998B"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="next"
        editable={!isSubmitting}
      />
      <TextInput
        style={styles.input}
        placeholder="Confirm password"
        placeholderTextColor="#A8998B"
        value={confirmPassword}
        onChangeText={setConfirmPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={handleRegister}
        editable={!isSubmitting}
      />

      {error && <Text style={styles.error}>{error}</Text>}

      <Pressable
        style={[styles.button, isSubmitting && styles.buttonDisabled]}
        onPress={handleRegister}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Register</Text>
        )}
      </Pressable>

      <Pressable onPress={goToLogin} disabled={isSubmitting} hitSlop={8}>
        <Text style={styles.footer}>
          Already have an account? <Text style={styles.link}>Log in</Text>
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: "#FBF7F2",
  },
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  heading: {
    fontSize: 28,
    fontWeight: "700",
    color: "#3D2E22",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: "#3D2E22",
  },
  error: {
    color: "#B3261E",
  },
  success: {
    borderWidth: 1,
    borderColor: "#B7D8B9",
    borderRadius: 8,
    backgroundColor: "#EAF5EA",
    padding: 12,
    fontSize: 15,
    color: "#2E6B31",
  },
  bold: {
    fontWeight: "700",
  },
  button: {
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "#C2652A",
    paddingVertical: 12,
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  footer: {
    marginTop: 8,
    fontSize: 15,
    color: "#7A6A5C",
    textAlign: "center",
  },
  link: {
    color: "#C2652A",
    fontWeight: "600",
  },
});
