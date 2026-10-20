"use server";

import { register } from "@/lib/api/auth";

export type RegisterState = {
  error: string | null;
  success: boolean;
  email: string; // sent back so the form keeps the email after a failed attempt
};

/**
 * Server Action behind the registration form. Runs on the Next.js server, so
 * the request to the gateway is server-to-server (no CORS involved).
 */
export async function registerAction(_prevState: RegisterState, formData: FormData): Promise<RegisterState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!email || !password) {
    return { error: "Please enter your email and password.", success: false, email };
  }

  // Only a typo check - the password policy itself is enforced by the backend
  if (password !== confirmPassword) {
    return { error: "Passwords do not match.", success: false, email };
  }

  const result = await register(email, password);
  if (!result.ok) {
    return { error: result.message, success: false, email };
  }

  return { error: null, success: true, email };
}
