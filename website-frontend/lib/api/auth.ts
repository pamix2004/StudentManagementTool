import { readErrorMessage } from "@/lib/apiClient";
import type { AccountActivationStatus, LoginDto } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

// Login and refreshJwtToken both answer with { "refresh_token": "...", "access_token": "..." }.
async function readLoginDto(response: Response): Promise<LoginDto | null> {
  try {
    const data = await response.json();
    if (typeof data.access_token === "string" && data.access_token && typeof data.refresh_token === "string" && data.refresh_token) {
      return data;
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
    response = await fetch(`${API_URL}/core-service/login`, {
      method: "POST",
      cache: "no-store",
      body: new URLSearchParams({ email, password }),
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
    const message = await readErrorMessage(response, "Your account is not activated yet.");
    return { ok: false, message: message };
  }

  if (response.status >= 400 && response.status < 500) {
    const body = (await response.text()).trim();
    return { ok: false, message: body || "Please check the entered data." };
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
      cache: "no-store",
      body: new URLSearchParams({ refresh_token: refreshToken }),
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

// How long logout waits for the backend, so a server that is down does not keep the user from logging out.
const LOGOUT_TIMEOUT_MS = 5000;

// Revokes the refresh token on the backend, so it can no longer be used after logout.
// Never throws: when the backend can't be reached the cookies are deleted anyway and the token stays valid.
export async function logout(refreshToken: string): Promise<void> {
  try {
    await fetch(`${API_URL}/core-service/logout`, {
      method: "POST",
      cache: "no-store",
      body: new URLSearchParams({ refresh_token: refreshToken }),
      signal: AbortSignal.timeout(LOGOUT_TIMEOUT_MS),
    });
  } catch {
    // Server not reachable or too slow, logout continues locally.
  }
}

export type RegisterResult =
  | { ok: true }
  | { ok: false; message: string };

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
    const body = (await response.text()).trim();
    return { ok: false, message: body || "Please check the entered data." };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type ForgotPasswordResult =
  | { ok: true }
  | { ok: false; message: string };

// Asks the backend to send a password reset link to the email address.
// The backend answers 200 whether the email has an account or not, so the page cannot tell either.
export async function forgotPassword(email: string): Promise<ForgotPasswordResult> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/core-service/forgotPassword`, {
      method: "POST",
      cache: "no-store",
      body: new URLSearchParams({ email: email }),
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

export type ResetPasswordResult =
  | { ok: true }
  | { ok: false; message: string };

// Sends the token from the reset link and the new password to the backend. Setting the password also activates the account.
export async function resetPassword(token: string, password: string): Promise<ResetPasswordResult> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/core-service/resetPassword`, {
      method: "POST",
      cache: "no-store",
      body: new URLSearchParams({ token: token, password: password }),
    });
  } catch {
    return { ok: false, message: "Could not reach the server. Is it running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  // 422 = the password is too weak, the backend answers with a plain text reason.
  if (response.status === 422) {
    const body = (await response.text()).trim();
    if (body === "") {
      return { ok: false, message: "The password is too weak." };
    }
    return { ok: false, message: body };
  }

  // 400 = the link is invalid, expired or already used, the backend message says which one.
  if (response.status >= 400 && response.status < 500) {
    const message = await readErrorMessage(response, "This password reset link is invalid.");
    return { ok: false, message: message };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type ActivateAccountResult =
  | { ok: true; status: AccountActivationStatus }
  | { ok: false; message: string };

// Sends the token from the activation link to the backend.
// Public endpoint, so plain fetch is used: the user does not have to be logged in.
export async function activateAccount(token: string): Promise<ActivateAccountResult> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/core-service/activateAccount`, {
      method: "POST",
      cache: "no-store",
      body: new URLSearchParams({ token: token }),
    });
  } catch {
    return { ok: false, message: "Could not reach the server. Is it running?" };
  }

  if (response.ok) {
    try {
      const data = await response.json();
      if (data.status === "ACTIVATED" || data.status === "ALREADY_ACTIVATED") {
        return { ok: true, status: data.status };
      }
    } catch {
      // Body was empty or not JSON, handled below.
    }
    return { ok: false, message: "The server returned an unexpected response." };
  }

  // 400 = invalid or expired link, the backend message says which one.
  if (response.status >= 400 && response.status < 500) {
    const message = await readErrorMessage(response, "This activation link is invalid.");
    return { ok: false, message: message };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
