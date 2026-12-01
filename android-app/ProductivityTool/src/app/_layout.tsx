import { SplashScreen, Stack } from "expo-router";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { isAccountActivated } from "@/lib/jwt";
import { getSession, loadSession, useSession } from "@/lib/session";

// Keep the splash screen visible until the saved tokens have been read.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { isLoading, tokens } = useSession();
  // The backend gives tokens only to activated accounts. Tokens saved before that rule (is_activated = 0) count as logged out,
  // the next login replaces them.
  const isLoggedIn = tokens !== null && isAccountActivated(tokens.access_token);

  // A background notification task may have loaded the session already and refreshed the tokens,
  // reading the storage again could replace them with older ones.
  useEffect(() => {
    if (getSession().isLoading) {
      loadSession();
    }
  }, []);

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hide();
    }
  }, [isLoading]);

  return (
    // Gestures like dragging a note only work inside of this view.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <Stack>
        <Stack.Protected guard={isLoggedIn}>
          <Stack.Screen name="(app)" options={{ headerShown: false }} />
        </Stack.Protected>

        <Stack.Protected guard={!isLoggedIn}>
          <Stack.Screen name="login" options={{ title: "Log in" }} />
          <Stack.Screen name="register" options={{ title: "Create an account" }} />
          <Stack.Screen name="forgot-password" options={{ title: "Forgot password" }} />
        </Stack.Protected>
      </Stack>
    </GestureHandlerRootView>
  );
}
