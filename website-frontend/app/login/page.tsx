import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/features/LoginForm";

export const metadata: Metadata = {
  title: "Log in · StudyFlow",
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-md border border-peach bg-sand p-6 shadow-sm">
        <h1 className="mb-6 text-2xl font-semibold text-stone-800">Log in</h1>
        <LoginForm />
        <p className="mt-4 text-right text-sm">
          <Link href="/forgot-password" className="text-accent transition-colors duration-200 hover:text-accent-hover">
            Forgot password?
          </Link>
        </p>
        <p className="mt-4 text-center text-sm text-stone-600">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-accent transition-colors duration-200 hover:text-accent-hover">
            Register
          </Link>
        </p>
      </div>
    </main>
  );
}
