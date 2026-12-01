import { revokeRefreshToken } from "@/lib/api/auth";
import { unregisterPushTokenFromServerAsync } from "@/lib/pushNotifications";
import { clearSession, getSession } from "@/lib/session";

// How long logout waits for the server, so a server that is down does not keep the user from logging out.
const REVOKE_TIMEOUT_MS = 5000;

// Logout of an activated user: this phone stops getting the user's pushes first, while the access token
// is still there to authenticate the request, then the refresh token is revoked and the session is cleared.
export async function logOutAsync(): Promise<void> {
  await unregisterPushTokenFromServerAsync();
  await revokeAndClearSessionAsync();
}

// Revokes the refresh token on the backend, so a copy of it can't be used anymore, then the login screen opens.
// Never throws: when the server can't be reached the session is cleared anyway and the token stays valid.
async function revokeAndClearSessionAsync(): Promise<void> {
  const tokens = getSession().tokens;
  if (tokens !== null) {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<void>((resolve) => {
      timeoutId = setTimeout(resolve, REVOKE_TIMEOUT_MS);
    });

    try {
      await Promise.race([revokeRefreshToken(tokens.refresh_token), timeout]);
    } catch (error) {
      console.warn("Logout: could not revoke the refresh token", error);
    } finally {
      clearTimeout(timeoutId);
    }
  }
  await clearSession();
}
