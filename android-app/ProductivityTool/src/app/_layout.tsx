import { SplashScreen, Stack } from "expo-router";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { getSession, loadSession, useSession } from "@/lib/session";

// Keep the splash screen visible until the saved tokens have been read.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { isLoading, tokens } = useSession();
  const isLoggedIn = tokens !== null;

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
        </Stack.Protected>
      </Stack>
    </GestureHandlerRootView>
  );
}
