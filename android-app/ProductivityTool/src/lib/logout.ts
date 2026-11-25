import { unregisterPushTokenFromServerAsync } from "@/lib/pushNotifications";
import { clearSession } from "@/lib/session";

// Logout of an activated user: this phone stops getting the user's pushes first, while the access token
// is still there to authenticate the request, then the session is cleared and the login screen opens.
export async function logOutAsync(): Promise<void> {
  await unregisterPushTokenFromServerAsync();
  await clearSession();
}
