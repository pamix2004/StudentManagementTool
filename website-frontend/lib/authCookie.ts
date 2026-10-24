import { cookies } from "next/headers";
import { decodeJwtPayload } from "@/lib/jwt";

export async function setAuthCookie(token: string) {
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
