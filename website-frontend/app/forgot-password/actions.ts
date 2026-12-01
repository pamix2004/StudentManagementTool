"use server";

import { forgotPassword } from "@/lib/api/auth";

export type ForgotPasswordState = {
  error: string | null;
  success: boolean;
  email: string;
};

export async function forgotPasswordAction(_prevState: ForgotPasswordState, formData: FormData): Promise<ForgotPasswordState> {
  const email = String(formData.get("email") ?? "").trim();

  if (email === "") {
    return { error: "Please enter your email address.", success: false, email: email };
  }

  const result = await forgotPassword(email);
  if (!result.ok) {
    return { error: result.message, success: false, email: email };
  }

  return { error: null, success: true, email: email };
}
