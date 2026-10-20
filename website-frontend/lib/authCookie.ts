import { cookies } from "next/headers";
import { decodeJwtPayload } from "@/lib/jwt";

/**
 * Stores the JWT in the httpOnly auth_token cookie. Only works inside Server
 * Actions and Route Handlers - Server Components cannot set cookies.
 */
export async function setAuthCookie(token: string) {
  // Make the cookie expire together with the token (exp is in seconds)
  const exp = decodeJwtPayload(token)?.exp;
  const maxAge = exp ? Math.max(0, exp - Math.floor(Date.now() / 1000)) : undefined;

  const cookieStore = await cookies();
  cookieStore.set("auth_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
}
