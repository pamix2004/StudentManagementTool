import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ResetPasswordForm } from "@/components/features/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Set a new password · StudyFlow",
};

async function ResetPassword({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // searchParams is a Promise in this Next.js version, it has to be awaited to read the ?token= value.
  const query = await searchParams;
  const token = query.token;

  // e.g. the link was cut off by the email client, or ?token= appears twice.
  if (typeof token !== "string" || token === "") {
    return (
      <p role="alert" className="rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-700">
        This password reset link is invalid.{" "}
        <Link href="/forgot-password" className="font-medium underline">
          Request a new one
        </Link>
        .
      </p>
    );
  }

  return <ResetPasswordForm token={token} />;
}

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-md border border-peach bg-sand p-6 shadow-sm">
        <h1 className="mb-6 text-2xl font-semibold text-stone-800">Set a new password</h1>
        {/* Reading searchParams makes the page dynamic, so it needs a Suspense boundary with a loading state. */}
        <Suspense fallback={<p className="text-stone-600">Loading...</p>}>
          <ResetPassword searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
