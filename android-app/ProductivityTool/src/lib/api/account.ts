import { fetchApi } from "@/lib/apiClient";
import { readPlainTextError } from "@/lib/api/auth";
import { API_URL } from "@/lib/config";

// Kept apart from auth.ts, because apiClient.ts imports auth.ts and this file needs fetchApi (the access token).

export type SendActivationMailResult =
  | { ok: true }
  | { ok: false; message: string };

// Asks the backend to send the activation link to the logged in user's email address again.
// POST /core-service/sendActivationMail, the only endpoint a not activated account may call.
export async function sendActivationMail(): Promise<SendActivationMailResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/sendActivationMail`, { method: "POST" });
  } catch {
    return { ok: false, message: "Could not reach the server. Is it running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readPlainTextError(response, "Could not send the activation email.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
