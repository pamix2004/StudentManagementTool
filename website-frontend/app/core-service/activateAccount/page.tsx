import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { activateAccount } from "@/lib/api/auth";

export const metadata: Metadata = {
  title: "Activate account · StudyFlow",
};

type ActivationMessage = {
  title: string;
  text: string;
  isError: boolean;
};

// Sends the token from the link to the backend and builds the message that is shown to the user.
async function getActivationMessage(token: string | string[] | undefined): Promise<ActivationMessage> {
  // e.g. the link was cut off by the email client, or ?token= appears twice.
  if (typeof token !== "string" || token === "") {
    return { title: "Activation failed", text: "This activation link is invalid.", isError: true };
  }

  const result = await activateAccount(token);
  if (!result.ok) {
    return { title: "Activation failed", text: result.message, isError: true };
  }

  if (result.status === "ALREADY_ACTIVATED") {
    return {
      title: "Account already activated",
      text: "This account was activated before. You can log in as usual.",
      isError: false,
    };
  }

  return {
    title: "Account activated",
    text: "Your account is now active. You can log in and start using StudyFlow.",
    isError: false,
  };
}

async function Activation({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // searchParams is a Promise in this Next.js version, it has to be awaited to read the ?token= value.
  const query = await searchParams;
  const message = await getActivationMessage(query.token);

  let titleClassName: string;
  if (message.isError) {
    titleClassName = "text-2xl font-semibold text-red-700";
  } else {
    titleClassName = "text-2xl font-semibold text-green-700";
  }

  return (
    <>
      <h1 className={titleClassName}>{message.title}</h1>
      <p className="mt-3 text-stone-600">{message.text}</p>
    </>
  );
}

export default function ActivateAccountPage({ searchParams }: PageProps<"/core-service/activateAccount">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-md border border-peach bg-sand p-6 text-center shadow-sm">
        {/* Reading searchParams makes the page dynamic, so it needs a Suspense boundary with a loading state. */}
        <Suspense fallback={<p className="text-stone-600">Activating your account...</p>}>
          <Activation searchParams={searchParams} />
        </Suspense>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-accent-hover"
        >
          Go to login
        </Link>
      </div>
    </main>
  );
}
