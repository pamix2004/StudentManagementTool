import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/features/LoginForm";

export const metadata: Metadata = {
  title: "Log in · StudyFlow",
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-md border border-slate-700 bg-slate-800 p-6 shadow-sm">
        <h1 className="mb-6 text-2xl font-semibold text-slate-100">Log in</h1>
        <LoginForm />
        <p className="mt-6 text-center text-sm text-slate-400">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-blue-500 transition-colors duration-200 hover:text-blue-400">
            Register
          </Link>
        </p>
      </div>
    </main>
  );
}
