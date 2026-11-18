import { unstable_rethrow } from "next/navigation";
import { fetchApi } from "@/lib/apiClient";
import type { LoginDto } from "@/lib/types";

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

export type SendActivationMailResult =
  | { ok: true }
  | { ok: false; message: string };

// Asks the backend to send the activation link to the logged-in user's email address again.
export async function sendActivationMail(): Promise<SendActivationMailResult> {
  let response: Response;
  try {
    // fetchApi adds the auth token and redirects to the login page on 401.
    response = await fetchApi(`${API_URL}/core-service/sendActivationMail`, {
      method: "POST",
    });
  } catch (err) {
    // redirect() works by throwing, so it must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not reach the server. Is it running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status >= 400 && response.status < 500) {
    const body = (await response.text()).trim();
    if (body === "") {
      return { ok: false, message: "Could not send the activation email." };
    }
    return { ok: false, message: body };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
