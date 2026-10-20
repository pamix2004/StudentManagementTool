const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type LoginResult =
  | { ok: true; token: string }
  | { ok: false; message: string };

/**
 * Sends the credentials to POST /core-service/login as a form-urlencoded body
 * (the controller reads them with @RequestParam). Expects the JWT as the plain
 * text response body on 200.
 *
 * Does not use fetchApi on purpose: here 401 means "bad credentials" and must
 * be shown in the form, not turned into a redirect to /login.
 */
export async function login(email: string, password: string): Promise<LoginResult> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/core-service/login`, {
      method: "POST",
      cache: "no-store",
      body: new URLSearchParams({ email, password }),
    });
  } catch {
    return { ok: false, message: "Could not reach the server. Is it running?" };
  }

  if (response.ok) {
    const token = (await response.text()).trim();
    if (!token) {
      return { ok: false, message: "The server did not return a login token." };
    }
    return { ok: true, token };
  }

  if (response.status === 401) {
    return { ok: false, message: "Invalid email or password." };
  }

  if (response.status >= 400 && response.status < 500) {
    // 400 and similar: show the validation message sent by the backend, if any
    const body = (await response.text()).trim();
    return { ok: false, message: body || "Please check the entered data." };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type RefreshTokenResult =
  | { ok: true; token: string }
  | { ok: false; reason: "unauthorized" | "not-activated" | "error"; message: string };

/**
 * Asks GET /core-service/refreshJwtToken for a new token. The gateway only
 * allows this endpoint for tokens with is_activated = false; the backend then
 * checks the database and issues a new token if the account has been activated
 * in the meantime (e.g. from the Android app).
 *
 * Backend responses:
 * - 200 -> new JWT as the plain text body
 * - 401 -> token missing or expired
 * - 403 -> account still not activated
 *
 * Does not use fetchApi on purpose: fetchApi turns 403 into forbidden(), but
 * here 403 is an expected answer that the caller has to handle.
 */
export async function refreshJwtToken(token: string): Promise<RefreshTokenResult> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/core-service/refreshJwtToken`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    return { ok: false, reason: "error", message: "Could not reach the server. Is it running?" };
  }

  if (response.ok) {
    const newToken = (await response.text()).trim();
    if (!newToken) {
      return { ok: false, reason: "error", message: "The server did not return a new token." };
    }
    return { ok: true, token: newToken };
  }

  if (response.status === 401) {
    return { ok: false, reason: "unauthorized", message: "Your session has expired." };
  }

  if (response.status === 403) {
    return { ok: false, reason: "not-activated", message: "Your account is not activated." };
  }

  return { ok: false, reason: "error", message: "Something went wrong on the server. Please try again later." };
}

export type RegisterResult =
  | { ok: true }
  | { ok: false; message: string };

/**
 * Sends the credentials to POST /core-service/register as a form-urlencoded
 * body (the controller reads them with @RequestParam). On 200 the account is
 * created but not activated yet; no token is returned.
 *
 * Backend responses:
 * - 409 -> an activated account with this email already exists
 * - 422 -> password rejected by the password policy
 */
export async function register(email: string, password: string): Promise<RegisterResult> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/core-service/register`, {
      method: "POST",
      cache: "no-store",
      body: new URLSearchParams({ email, password }),
    });
  } catch {
    return { ok: false, message: "Could not reach the server. Is it running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status >= 400 && response.status < 500) {
    // 409 / 422 / 400: the backend sends a readable message as plain text
    const body = (await response.text()).trim();
    return { ok: false, message: body || "Please check the entered data." };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
