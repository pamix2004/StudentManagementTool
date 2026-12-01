import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput } from "react-native";
import { forgotPassword } from "@/lib/api/auth";

// Sends a password reset link to the email address. The link opens the web app, where the new password is set.
// Setting it also activates an account that was not activated yet.
export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  async function handleSubmit() {
    const trimmedEmail = email.trim();
    if (trimmedEmail === "") {
      setError("Please enter your email address.");
      return;
    }

    setError(null);
    setIsSubmitting(true);

    const result = await forgotPassword(trimmedEmail);
    setIsSubmitting(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }

    setIsSent(true);
  }

  // The screen is normally opened from the login screen, so going back shows it again.
  function goToLogin() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/login");
    }
  }

  // The message is the same whether the email has an account or not, so the app does not reveal which emails are registered.
  if (isSent) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
        <Text style={styles.heading}>Check your email</Text>
        <Text style={styles.success}>
          If an account with this email exists, you will receive an email with a link to set a new password. The link
          expires in 15 minutes.
        </Text>

        <Pressable style={styles.button} onPress={goToLogin}>
          <Text style={styles.buttonText}>Back to log in</Text>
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
      <Text style={styles.heading}>Forgot password</Text>
      <Text style={styles.message}>Enter your email address and we will send you a link to set a new password.</Text>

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
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
        editable={!isSubmitting}
      />

      {error && <Text style={styles.error}>{error}</Text>}

      <Pressable
        style={[styles.button, isSubmitting && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>Send reset link</Text>
        )}
      </Pressable>

      <Pressable onPress={goToLogin} disabled={isSubmitting} hitSlop={8}>
        <Text style={styles.footer}>
          <Text style={styles.link}>Back to log in</Text>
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
  },
  message: {
    fontSize: 16,
    color: "#7A6A5C",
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
    textAlign: "center",
  },
  link: {
    color: "#C2652A",
    fontWeight: "600",
  },
});
