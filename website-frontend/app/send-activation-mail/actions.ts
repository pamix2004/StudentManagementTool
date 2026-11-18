"use server";

import { sendActivationMail, type SendActivationMailResult } from "@/lib/api/auth";

// Server action, because the auth token is in an httpOnly cookie that only the server can read.
export async function sendActivationMailAction(): Promise<SendActivationMailResult> {
  return sendActivationMail();
}
