import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/components/features/RegisterForm";

export const metadata: Metadata = {
  title: "Register · StudyFlow",
};

export default function RegisterPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-md border border-peach bg-sand p-6 shadow-sm">
        <h1 className="mb-6 text-2xl font-semibold text-stone-800">Create an account</h1>
        <RegisterForm />
        <p className="mt-6 text-center text-sm text-stone-600">
          Already have an account?{" "}
          <Link href="/login" className="text-accent transition-colors duration-200 hover:text-accent-hover">
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
