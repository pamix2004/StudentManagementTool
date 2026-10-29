"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refreshJwtToken } from "@/lib/api/auth";
import { setAuthCookies } from "@/lib/authCookie";
import { decodeJwtPayload } from "@/lib/jwt";

export type RefreshTokenState =
  | { status: "refreshed" }
  | { status: "not-activated" }
  | { status: "error"; message: string };

export async function refreshTokenAction(): Promise<RefreshTokenState> {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get("refresh_token")?.value;
  if (!refreshToken) {
    redirect("/login");
  }

  const result = await refreshJwtToken(refreshToken);
  if (!result.ok) {
    if (result.reason === "unauthorized") {
      redirect("/login");
    }
    return { status: "error", message: result.message };
  }

  // The old refresh token is revoked now, so the new tokens must be saved even if the account is still not activated.
  await setAuthCookies(result.tokens);

  if (decodeJwtPayload(result.tokens.access_token)?.is_activated !== 1) {
    return { status: "not-activated" };
  }
  return { status: "refreshed" };
}
