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

export type RegisterResult =
  | { ok: true }
  | { ok: false; message: string };

// POST /core-service/register with email and password as form parameters.
// The backend sends an activation link to the email address, the account can be used after it was opened.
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

  // 409 = the account is already active, 422 = the password is too weak. The backend answers with a plain text reason.
  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readPlainTextError(response, "Please check the entered data.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

// Register and sendActivationMail answer errors with a plain text body instead of { "message": "..." }.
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
