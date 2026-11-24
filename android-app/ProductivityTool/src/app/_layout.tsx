import { SplashScreen, Stack } from "expo-router";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { isAccountActivated } from "@/lib/jwt";
import { getSession, loadSession, useSession } from "@/lib/session";

// Keep the splash screen visible until the saved tokens have been read.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { isLoading, tokens } = useSession();
  const isLoggedIn = tokens !== null;
  // Read from the access token, so it changes as soon as a refreshed token says the account was activated.
  const isActivated = tokens !== null && isAccountActivated(tokens.access_token);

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
        <Stack.Protected guard={isActivated}>
          <Stack.Screen name="(app)" options={{ headerShown: false }} />
        </Stack.Protected>

        {/* The backend lets a not activated account log in, but answers 403 to almost every request. */}
        <Stack.Protected guard={isLoggedIn && !isActivated}>
          <Stack.Screen name="activate" options={{ title: "Activate your account" }} />
        </Stack.Protected>

        <Stack.Protected guard={!isLoggedIn}>
          <Stack.Screen name="login" options={{ title: "Log in" }} />
          <Stack.Screen name="register" options={{ title: "Create an account" }} />
        </Stack.Protected>
      </Stack>
    </GestureHandlerRootView>
  );
}
