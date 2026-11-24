import Constants from "expo-constants";

const API_GATEWAY_PORT = 8080;

// Address of the API gateway, e.g. http://10.10.10.167:8080.
// In development the app is loaded from the Metro bundler running on the computer, and hostUri is
// that computer's address ("10.10.10.167:8081"), so the gateway on the same computer is reached at the same IP.
// Set EXPO_PUBLIC_API_URL in .env.local to override it (required for builds that do not run through Metro).
function resolveApiUrl(): string {
  const overrideUrl = process.env.EXPO_PUBLIC_API_URL;
  if (overrideUrl !== undefined && overrideUrl !== "") {
    return overrideUrl;
  }

  const expoConfig = Constants.expoConfig;
  if (expoConfig !== null && expoConfig.hostUri !== undefined) {
    const host = expoConfig.hostUri.split(":")[0];
    return `http://${host}:${API_GATEWAY_PORT}`;
  }

  // 10.0.2.2 is how the Android emulator reaches "localhost" of the computer it runs on.
  return `http://10.0.2.2:${API_GATEWAY_PORT}`;
}

export const API_URL = resolveApiUrl();
