import Link from "next/link";
import AccountActivationCheck from "@/components/features/AccountActivationCheck";

// Rendered when fetchApi calls forbidden() after the gateway returns 403,
// which happens when the user's token says the account is not activated yet.
// AccountActivationCheck first tries to get a fresh token, in case the account
// was activated on another device, and shows the message below only if that fails.
export default function Forbidden() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-16 text-center">
      <AccountActivationCheck>
        <h1 className="text-4xl font-bold text-slate-100">
          Your account is not activated
        </h1>
        <p className="mt-4 text-lg text-slate-400">
          Please activate your account by clicking the link we sent to your
          email address, then log in again.
        </p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-blue-500"
        >
          Back to home
        </Link>
      </AccountActivationCheck>
    </main>
  );
}
