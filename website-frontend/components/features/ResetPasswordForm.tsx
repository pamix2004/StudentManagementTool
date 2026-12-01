"use client";

// Client component, because useActionState keeps the form result (error or success) between submits.
import { useActionState } from "react";
import Link from "next/link";
import { resetPasswordAction, type ResetPasswordState } from "@/app/reset-password/actions";

const initialState: ResetPasswordState = { error: null, success: false };

const inputClass =
  "w-full rounded-md border border-peach bg-cream px-3 py-2 text-stone-800 transition-colors duration-200 focus:border-accent focus:outline-none";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPasswordAction, initialState);

  if (state.success) {
    return (
      <div>
        <p
          role="status"
          className="rounded-md border border-green-500/40 bg-green-500/10 px-3 py-2 text-sm text-green-700"
        >
          Your password has been changed and your account is active. You can now log in with the new password.
        </p>
        <Link
          href="/login"
          className="mt-4 block w-full rounded-md bg-accent px-4 py-2 text-center font-medium text-white transition-colors duration-200 hover:bg-accent-hover"
        >
          Go to log in
        </Link>
      </div>
    );
  }

  let errorMessage = null;
  if (state.error !== null) {
    errorMessage = (
      <p role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-700">
        {state.error}
      </p>
    );
  }

  let buttonText: string;
  if (pending) {
    buttonText = "Saving...";
  } else {
    buttonText = "Set new password";
  }

  return (
    <form action={formAction} className="space-y-4">
      {errorMessage}

      <input type="hidden" name="token" value={token} />

      <div>
        <label htmlFor="password" className="mb-1 block text-sm text-stone-600">
          New password
        </label>
        <input id="password" name="password" type="password" required autoComplete="new-password" className={inputClass} />
      </div>

      <div>
        <label htmlFor="confirmPassword" className="mb-1 block text-sm text-stone-600">
          Confirm new password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          autoComplete="new-password"
          className={inputClass}
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-accent px-4 py-2 font-medium text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {buttonText}
      </button>

      <p className="text-center text-sm text-stone-600">
        <Link href="/forgot-password" className="text-accent transition-colors duration-200 hover:text-accent-hover">
          Request a new link
        </Link>
      </p>
    </form>
  );
}
