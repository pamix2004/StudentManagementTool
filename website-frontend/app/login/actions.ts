"use server";

import { redirect } from "next/navigation";
import { login } from "@/lib/api/auth";
import { setAuthCookie } from "@/lib/authCookie";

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

  await setAuthCookie(result.token);

  // redirect() works by throwing, so it must stay outside any try/catch
  redirect("/");
}
