import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/features/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot password · StudyFlow",
};

export default function ForgotPasswordPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-md border border-peach bg-sand p-6 shadow-sm">
        <h1 className="mb-2 text-2xl font-semibold text-stone-800">Forgot password</h1>
        <p className="mb-6 text-sm text-stone-600">
          Enter your email address and we will send you a link to set a new password.
        </p>
        <ForgotPasswordForm />
        <p className="mt-6 text-center text-sm text-stone-600">
          <Link href="/login" className="text-accent transition-colors duration-200 hover:text-accent-hover">
            Back to log in
          </Link>
        </p>
      </div>
    </main>
  );
}
