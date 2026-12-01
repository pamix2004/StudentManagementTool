"use server";

import { resetPassword } from "@/lib/api/auth";

export type ResetPasswordState = {
  error: string | null;
  success: boolean;
};

export async function resetPasswordAction(_prevState: ResetPasswordState, formData: FormData): Promise<ResetPasswordState> {
  // The token from the email link is sent along as a hidden form field.
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (token === "") {
    return { error: "This password reset link is invalid.", success: false };
  }

  if (password === "") {
    return { error: "Please enter a new password.", success: false };
  }

  if (password !== confirmPassword) {
    return { error: "Passwords do not match.", success: false };
  }

  const result = await resetPassword(token, password);
  if (!result.ok) {
    return { error: result.message, success: false };
  }

  return { error: null, success: true };
}
