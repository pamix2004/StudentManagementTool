import { fetchApi } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";

const PUSH_TOKENS_URL = `${API_URL}/core-service/push-tokens`;

// PUT /core-service/push-tokens with { "expo_push_token": "ExponentPushToken[...]" }, answers 204.
// Safe to call again with the same token. Returns true when the server stored the token.
export async function registerPushToken(expoPushToken: string): Promise<boolean> {
  return sendPushToken("PUT", expoPushToken);
}

// DELETE /core-service/push-tokens with the same body, answers 204 (also when the token was not stored).
// Returns true when the server removed the token.
export async function unregisterPushToken(expoPushToken: string): Promise<boolean> {
  return sendPushToken("DELETE", expoPushToken);
}

async function sendPushToken(method: "PUT" | "DELETE", expoPushToken: string): Promise<boolean> {
  let response: Response;
  try {
    response = await fetchApi(PUSH_TOKENS_URL, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expo_push_token: expoPushToken }),
    });
  } catch {
    console.warn(`Push token: could not reach the server (${method})`);
    return false;
  }

  if (!response.ok) {
    console.warn(`Push token: server answered ${response.status} (${method})`);
    return false;
  }
  return true;
}
