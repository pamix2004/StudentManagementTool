import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text } from "react-native";
import { sendActivationMail } from "@/lib/api/account";
import { refreshTokens } from "@/lib/apiClient";
import { clearSession } from "@/lib/session";

type SendState = "idle" | "sending" | "sent" | "error";

// Shown to a logged in user whose account is not activated yet.
// The account is activated with the link from the email, which opens the web app.
// After that a new access token says is_activated = 1 and the root layout switches to the app on its own.
export default function ActivateScreen() {
  const [isChecking, setIsChecking] = useState(true);
  const [checkError, setCheckError] = useState<string | null>(null);
  // True after the user pressed "I have activated it" and the account was still not activated.
  const [isStillInactive, setIsStillInactive] = useState(false);

  const [sendState, setSendState] = useState<SendState>("idle");
  const [sendError, setSendError] = useState<string | null>(null);

  // refreshed is true when the server answered, then the new token tells the current account status.
  // A revoked refresh token clears the session, then the login screen is shown instead.
  function showCheckResult(refreshed: boolean) {
    setIsChecking(false);
    if (!refreshed) {
      setCheckError("Could not check your account. Is the server running?");
    }
  }

  // The account may have been activated since the last token was issued (for example in the web app).
  useEffect(() => {
    refreshTokens().then(showCheckResult);
  }, []);

  async function handleCheckAgain() {
    setIsChecking(true);
    setCheckError(null);
    setIsStillInactive(false);

    const refreshed = await refreshTokens();
    showCheckResult(refreshed);
    // When the account is active this screen is already being replaced by the app.
    setIsStillInactive(refreshed);
  }

  async function handleSendMail() {
    setSendState("sending");
    setSendError(null);
    const result = await sendActivationMail();
    if (result.ok) {
      setSendState("sent");
    } else {
      setSendError(result.message);
      setSendState("error");
    }
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.container}>
      <Text style={styles.heading}>Your account is not activated</Text>
      <Text style={styles.message}>
        Please activate your account by opening the link we sent to your email address, then come back and tap the
        button below.
      </Text>

      {checkError && <Text style={styles.error}>{checkError}</Text>}
      {isStillInactive && !isChecking && (
        <Text style={styles.error}>Your account is still not activated. Open the link from the email and try again.</Text>
      )}

      <Pressable
        style={[styles.button, isChecking && styles.buttonDisabled]}
        onPress={handleCheckAgain}
        disabled={isChecking}
      >
        {isChecking ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>I have activated my account</Text>
        )}
      </Pressable>

      <Pressable
        style={[styles.secondaryButton, sendState === "sending" && styles.buttonDisabled]}
        onPress={handleSendMail}
        disabled={sendState === "sending"}
      >
        {sendState === "sending" ? (
          <ActivityIndicator color="#C2652A" />
        ) : (
          <Text style={styles.secondaryButtonText}>Send the activation email again</Text>
        )}
      </Pressable>

      {sendState === "sent" && <Text style={styles.success}>Activation email sent. Check your inbox.</Text>}
      {sendState === "error" && <Text style={styles.error}>{sendError}</Text>}

      <Pressable onPress={clearSession} hitSlop={8}>
        <Text style={styles.logout}>Log out</Text>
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
    fontSize: 24,
    fontWeight: "700",
    color: "#3D2E22",
  },
  message: {
    fontSize: 16,
    color: "#7A6A5C",
    marginBottom: 8,
  },
  error: {
    color: "#B3261E",
  },
  success: {
    color: "#2E6B31",
  },
  button: {
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "#C2652A",
    paddingVertical: 12,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  secondaryButton: {
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    paddingVertical: 12,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#C2652A",
  },
  logout: {
    marginTop: 8,
    fontSize: 15,
    color: "#7A6A5C",
    textAlign: "center",
  },
});
