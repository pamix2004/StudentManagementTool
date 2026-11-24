import { refreshJwtToken } from "@/lib/api/auth";
import { isTokenExpiredOrExpiringSoon } from "@/lib/jwt";
import { clearSession, getSession, saveSession } from "@/lib/session";

// Sends the request with the access token of the logged in user.
// The access token is refreshed first when it is about to expire, and once more if the server still answers 401.
export async function fetchApi(apiPath: string, init: RequestInit = {}): Promise<Response> {
  const tokens = getSession().tokens;
  if (tokens && isTokenExpiredOrExpiringSoon(tokens.access_token)) {
    await refreshTokens();
  }

  const accessToken = getSession().tokens?.access_token;
  const response = await send(apiPath, init, accessToken);
  if (response.status !== 401 || !accessToken) {
    return response;
  }

  // The server rejected the access token. Another request may have refreshed it in the meantime, otherwise refresh now.
  const currentAccessToken = getSession().tokens?.access_token;
  const hasNewToken = (currentAccessToken && currentAccessToken !== accessToken) || (await refreshTokens());
  if (!hasNewToken) {
    return response;
  }

  const retryResponse = await send(apiPath, init, getSession().tokens?.access_token);

  // Even a fresh token is rejected. Clearing the session sends the user back to the login screen.
  if (retryResponse.status === 401) {
    await clearSession();
  }
  return retryResponse;
}

function send(apiPath: string, init: RequestInit, accessToken: string | undefined): Promise<Response> {
  const headers = new Headers(init.headers);
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }
  return fetch(apiPath, { ...init, headers });
}

// Requests that need a new token at the same time share one refresh, so the refresh token is exchanged only once.
let refreshInProgress: Promise<boolean> | null = null;

// Returns true when new tokens were saved. Also used by the activation screen,
// because only a new access token tells whether the account was activated in the meantime.
export function refreshTokens(): Promise<boolean> {
  refreshInProgress ??= exchangeRefreshToken().finally(() => {
    refreshInProgress = null;
  });
  return refreshInProgress;
}

// Returns true when new tokens were saved.
async function exchangeRefreshToken(): Promise<boolean> {
  const refreshToken = getSession().tokens?.refresh_token;
  if (!refreshToken) {
    return false;
  }

  const result = await refreshJwtToken(refreshToken);

  // The user logged out or logged in again while waiting for the answer, so it no longer belongs to this session.
  if (getSession().tokens?.refresh_token !== refreshToken) {
    return false;
  }

  if (!result.ok) {
    // The refresh token is invalid or revoked, the user has to log in again.
    // If the backend could not be reached the session is kept, so the next request can try again.
    if (result.reason === "unauthorized") {
      await clearSession();
    }
    return false;
  }

  try {
    await saveSession(result.tokens);
  } catch {
    return false;
  }
  return true;
}

// Error answers of the backend look like { "message": "..." }. Returns that message, or the fallback when there is none.
export async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data.message === "string" && data.message.trim()) {
      return data.message;
    }
  } catch {
    // Body was empty or not JSON.
  }
  return fallback;
}
