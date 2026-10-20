"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { login } from "@/lib/api/auth";
import { decodeJwtPayload } from "@/lib/jwt";

export type LoginState = {
  error: string | null;
  email: string; // sent back so the form keeps the email after a failed attempt
};

/**
 * Server Action behind the login form. Runs on the Next.js server, so the
 * request to the gateway is server-to-server and the token never has to be
 * readable by browser JavaScript.
 */
export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Please enter your email and password.", email };
  }

  const result = await login(email, password);
  if (!result.ok) {
    return { error: result.message, email };
  }

  // Make the cookie expire together with the token (exp is in seconds)
  const exp = decodeJwtPayload(result.token)?.exp;
  const maxAge = exp ? Math.max(0, exp - Math.floor(Date.now() / 1000)) : undefined;

  const cookieStore = await cookies();
  cookieStore.set("auth_token", result.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });

  // redirect() works by throwing, so it must stay outside any try/catch
  redirect("/");
}
