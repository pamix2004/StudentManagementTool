import Link from "next/link";

// Shown when the backend answers 403. Only activated accounts get a token, so this means the page is not available to this user.
export default function Forbidden() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-16 text-center">
      <h1 className="text-4xl font-bold text-stone-800">No access</h1>
      <p className="mt-4 text-lg text-stone-600">You don&apos;t have access to this page.</p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-accent-hover"
      >
        Back to home
      </Link>
    </main>
  );
}
