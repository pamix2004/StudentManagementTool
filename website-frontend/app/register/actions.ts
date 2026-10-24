"use server";

import { register } from "@/lib/api/auth";

export type RegisterState = {
  error: string | null;
  success: boolean;
  email: string;
};

export async function registerAction(_prevState: RegisterState, formData: FormData): Promise<RegisterState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!email || !password) {
    return { error: "Please enter your email and password.", success: false, email };
  }

  if (password !== confirmPassword) {
    return { error: "Passwords do not match.", success: false, email };
  }

  const result = await register(email, password);
  if (!result.ok) {
    return { error: result.message, success: false, email };
  }

  return { error: null, success: true, email };
}
