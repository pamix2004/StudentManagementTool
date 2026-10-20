"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/**
 * Server Action behind the navbar's "Log out" button. Logging out only removes
 * the auth_token cookie - the backend is stateless (JWT), so it is not called.
 */
export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete("auth_token");

  redirect("/");
}
