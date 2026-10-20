"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refreshJwtToken } from "@/lib/api/auth";
import { setAuthCookie } from "@/lib/authCookie";

export type RefreshTokenState =
  | { status: "refreshed" }
  | { status: "not-activated" }
  | { status: "error"; message: string };

/**
 * Server Action called by the forbidden page before it tells the user their
 * account is not activated. The account may have been activated on another
 * device while this browser still holds the old token with is_activated = false,
 * so we ask the backend for a fresh token first.
 */
export async function refreshTokenAction(): Promise<RefreshTokenState> {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;
  if (!token) {
    redirect("/login");
  }

  const result = await refreshJwtToken(token);
  if (result.ok) {
    await setAuthCookie(result.token);
    return { status: "refreshed" };
  }

  // redirect() works by throwing, so it must stay outside any try/catch
  if (result.reason === "unauthorized") {
    redirect("/login");
  }
  if (result.reason === "not-activated") {
    return { status: "not-activated" };
  }
  return { status: "error", message: result.message };
}
