import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";

// Login answers with { "refresh_token": "...", "access_token": "..." }.
export type LoginDto = {
  refresh_token: string;
  access_token: string;
};

export type Session = {
  // True until the tokens saved on the device have been read.
  isLoading: boolean;
  tokens: LoginDto | null;
};

const ACCESS_TOKEN_KEY = "access_token";
const REFRESH_TOKEN_KEY = "refresh_token";

// The session lives outside of React, so plain functions like fetchApi can read and clear it.
let session: Session = { isLoading: true, tokens: null };
const listeners = new Set<() => void>();

function setSession(next: Session) {
  session = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSession(): Session {
  return session;
}

// Re-renders the component whenever the session changes.
export function useSession(): Session {
  return useSyncExternalStore(subscribe, getSession);
}

// Reads the tokens saved by a previous login. Called once when the app starts.
export async function loadSession() {
  let tokens: LoginDto | null = null;
  try {
    const [access_token, refresh_token] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
    ]);
    if (access_token && refresh_token) {
      tokens = { access_token, refresh_token };
    }
  } catch {
    // Storage could not be read, the user just has to log in again.
  }
  setSession({ isLoading: false, tokens });
}

export async function saveSession(tokens: LoginDto) {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.access_token),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refresh_token),
  ]);
  setSession({ isLoading: false, tokens });
}

export async function clearSession() {
  setSession({ isLoading: false, tokens: null });
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
  ]);
}
