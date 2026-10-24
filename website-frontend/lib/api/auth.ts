const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type LoginResult =
  | { ok: true; token: string }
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
    const body = (await response.text()).trim();
    return { ok: false, message: body || "Please check the entered data." };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type RefreshTokenResult =
  | { ok: true; token: string }
  | { ok: false; reason: "unauthorized" | "not-activated" | "error"; message: string };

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
