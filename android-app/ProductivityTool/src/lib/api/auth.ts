import { API_URL } from "@/lib/config";
import type { LoginDto } from "@/lib/session";

async function readLoginDto(response: Response): Promise<LoginDto | null> {
  try {
    const data = await response.json();
    if (typeof data.access_token === "string" && data.access_token && typeof data.refresh_token === "string" && data.refresh_token) {
      return { access_token: data.access_token, refresh_token: data.refresh_token };
    }
  } catch {
    // Body was empty or not JSON.
  }
  return null;
}

export type LoginResult =
  | { ok: true; tokens: LoginDto }
  | { ok: false; message: string };

export async function login(email: string, password: string): Promise<LoginResult> {
  let response: Response;
  try {
    // The backend reads email and password as form parameters.
    response = await fetch(`${API_URL}/core-service/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`,
    });
  } catch {
    return { ok: false, message: "Could not reach the server. Is it running?" };
  }

  if (response.ok) {
    const tokens = await readLoginDto(response);
    if (!tokens) {
      return { ok: false, message: "The server did not return a login token." };
    }
    return { ok: true, tokens };
  }

  if (response.status === 401) {
    return { ok: false, message: "Invalid email or password." };
  }

  // 403 = the password is correct, but the account is not activated yet. The backend message says what to do.
  if (response.status === 403) {
    return { ok: false, message: await readJsonErrorMessage(response, "Your account is not activated yet.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type RefreshTokenResult =
  | { ok: true; tokens: LoginDto }
  | { ok: false; reason: "unauthorized" | "error"; message: string };

// Exchanges the refresh token for a new access token and a new refresh token.
// The backend revokes the old refresh token, so both new tokens must be saved.
export async function refreshJwtToken(refreshToken: string): Promise<RefreshTokenResult> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/core-service/refreshJwtToken`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `refresh_token=${encodeURIComponent(refreshToken)}`,
    });
  } catch {
    return { ok: false, reason: "error", message: "Could not reach the server. Is it running?" };
  }

  if (response.ok) {
    const tokens = await readLoginDto(response);
    if (!tokens) {
      return { ok: false, reason: "error", message: "The server did not return a new token." };
    }
    return { ok: true, tokens };
  }

  if (response.status === 401) {
    return { ok: false, reason: "unauthorized", message: "Your session has expired." };
  }

  return { ok: false, reason: "error", message: "Something went wrong on the server. Please try again later." };
}

// Revokes the refresh token on the backend, so it can no longer be used after logout.
// Public endpoint: the access token may already be expired, owning the refresh token is enough.
export async function revokeRefreshToken(refreshToken: string): Promise<void> {
  await fetch(`${API_URL}/core-service/logout`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `refresh_token=${encodeURIComponent(refreshToken)}`,
  });
}

export type RegisterResult =
  | { ok: true }
  | { ok: false; message: string };

// POST /core-service/register with email and password as form parameters.
// The backend answers 200 whether the email had an account or not, and sends the matching email
// (activation link, password reset link, or a notice that somebody tried to register).
export async function register(email: string, password: string): Promise<RegisterResult> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/core-service/register`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`,
    });
  } catch {
    return { ok: false, message: "Could not reach the server. Is it running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  // 422 = the password is too weak. The backend answers with a plain text reason.
  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readPlainTextError(response, "Please check the entered data.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type ForgotPasswordResult =
  | { ok: true }
  | { ok: false; message: string };

// POST /core-service/forgotPassword with the email as a form parameter.
// The backend answers 200 whether the email has an account or not. The link in the email opens the web app.
export async function forgotPassword(email: string): Promise<ForgotPasswordResult> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/core-service/forgotPassword`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `email=${encodeURIComponent(email)}`,
    });
  } catch {
    return { ok: false, message: "Could not reach the server. Is it running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: "Please check the entered email address." };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

// Spring error answers look like { "message": "..." }. apiClient.ts has the same helper, but it imports this file.
async function readJsonErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data.message === "string" && data.message.trim() !== "") {
      return data.message;
    }
  } catch {
    // Body was empty or not JSON.
  }
  return fallback;
}

// Register answers errors with a plain text body instead of { "message": "..." }.
export async function readPlainTextError(response: Response, fallback: string): Promise<string> {
  try {
    const text = (await response.text()).trim();
    if (text !== "") {
      return text;
    }
  } catch {
    // Body could not be read.
  }
  return fallback;
}
