"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refreshJwtToken } from "@/lib/api/auth";
import { setAuthCookie } from "@/lib/authCookie";

export type RefreshTokenState =
  | { status: "refreshed" }
  | { status: "not-activated" }
  | { status: "error"; message: string };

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

  if (result.reason === "unauthorized") {
    redirect("/login");
  }
  if (result.reason === "not-activated") {
    return { status: "not-activated" };
  }
  return { status: "error", message: result.message };
}
