import { cookies } from "next/headers";
import { decodeJwtPayload } from "@/lib/jwt";
import type { LoginDto } from "@/lib/types";

// The backend does not give refresh tokens an expiry date, so the browser keeps the cookie for 30 days.
export const REFRESH_TOKEN_MAX_AGE = 30 * 24 * 60 * 60;

export const authCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
} as const;

// Seconds until the access token expires, so the cookie disappears together with the token.
export function accessTokenMaxAge(token: string): number | undefined {
  const exp = decodeJwtPayload(token)?.exp;
  return exp ? Math.max(0, exp - Math.floor(Date.now() / 1000)) : undefined;
}

export async function setAuthCookies(tokens: LoginDto) {
  const cookieStore = await cookies();
  cookieStore.set("auth_token", tokens.access_token, {
    ...authCookieOptions,
    maxAge: accessTokenMaxAge(tokens.access_token),
  });
  cookieStore.set("refresh_token", tokens.refresh_token, {
    ...authCookieOptions,
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });
}
