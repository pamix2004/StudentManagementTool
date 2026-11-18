import Link from "next/link";
import AccountActivationCheck from "@/components/features/AccountActivationCheck";
import SendActivationMailButton from "@/components/features/SendActivationMailButton";

export default function Forbidden() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-16 text-center">
      <AccountActivationCheck>
        <h1 className="text-4xl font-bold text-stone-800">
          Your account is not activated
        </h1>
        <p className="mt-4 text-lg text-stone-600">
          Please activate your account by clicking the link we sent to your
          email address, then log in again.
        </p>
        <SendActivationMailButton />
        <Link
          href="/"
          className="mt-8 inline-block rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-accent-hover"
        >
          Back to home
        </Link>
      </AccountActivationCheck>
    </main>
  );
}
