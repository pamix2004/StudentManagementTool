"use server";

import { redirect } from "next/navigation";
import { login } from "@/lib/api/auth";
import { setAuthCookies } from "@/lib/authCookie";

export type LoginState = {
  error: string | null;
  email: string;
};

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

  await setAuthCookies(result.tokens);

  redirect("/");
}
