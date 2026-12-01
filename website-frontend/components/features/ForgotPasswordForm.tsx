"use client";

// Client component, because useActionState keeps the form result (error or success) between submits.
import { useActionState } from "react";
import { forgotPasswordAction, type ForgotPasswordState } from "@/app/forgot-password/actions";

const initialState: ForgotPasswordState = { error: null, success: false, email: "" };

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(forgotPasswordAction, initialState);

  // The message is the same whether the email has an account or not, so the page does not reveal which emails are registered.
  if (state.success) {
    return (
      <p
        role="status"
        className="rounded-md border border-green-500/40 bg-green-500/10 px-3 py-2 text-sm text-green-700"
      >
        If an account with this email exists, you will receive an email with a link to set a new password.
        The link expires in 15 minutes.
      </p>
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
    buttonText = "Sending...";
  } else {
    buttonText = "Send reset link";
  }

  return (
    <form action={formAction} className="space-y-4">
      {errorMessage}

      <div>
        <label htmlFor="email" className="mb-1 block text-sm text-stone-600">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.email}
          className="w-full rounded-md border border-peach bg-cream px-3 py-2 text-stone-800 transition-colors duration-200 focus:border-accent focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-accent px-4 py-2 font-medium text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {buttonText}
      </button>
    </form>
  );
}
