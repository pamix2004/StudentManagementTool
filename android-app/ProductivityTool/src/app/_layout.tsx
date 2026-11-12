import { SplashScreen, Stack } from "expo-router";
import { useEffect } from "react";
import { loadSession, useSession } from "@/lib/session";

// Keep the splash screen visible until the saved tokens have been read.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const { isLoading, tokens } = useSession();
  const isLoggedIn = tokens !== null;

  useEffect(() => {
    loadSession();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hide();
    }
  }, [isLoading]);

  return (
    <Stack>
      <Stack.Protected guard={isLoggedIn}>
        <Stack.Screen name="(app)" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={!isLoggedIn}>
        <Stack.Screen name="login" options={{ title: "Log in" }} />
      </Stack.Protected>
    </Stack>
  );
}
