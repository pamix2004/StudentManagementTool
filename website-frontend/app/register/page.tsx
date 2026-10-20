import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/features/RegisterForm";

export const metadata: Metadata = {
  title: "Register · StudyFlow",
};

export default function RegisterPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-md border border-slate-700 bg-slate-800 p-6 shadow-sm">
        <h1 className="mb-6 text-2xl font-semibold text-slate-100">Create an account</h1>
        <RegisterForm />
        <p className="mt-6 text-center text-sm text-slate-400">
          Already have an account?{" "}
          <Link href="/login" className="text-blue-500 transition-colors duration-200 hover:text-blue-400">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
