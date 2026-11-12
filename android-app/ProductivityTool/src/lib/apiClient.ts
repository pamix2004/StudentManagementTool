import { clearSession, getSession } from "@/lib/session";

// Sends the request with the access token of the logged in user.
export async function fetchApi(apiPath: string, init: RequestInit = {}): Promise<Response> {
  const accessToken = getSession().tokens?.access_token;

  const headers = new Headers(init.headers);
  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(apiPath, { ...init, headers });

  // The access token is missing, invalid or expired. Clearing the session sends the user back to the login screen.
  if (response.status === 401) {
    await clearSession();
  }

  return response;
}
