import Link from "next/link";

// Replaces Next.js's built-in 404 page, which injects its own <style> on <body>
// (white/black background) that overrides the app palette.
export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-16 text-center">
      <h1 className="text-4xl font-bold text-stone-800">Page not found</h1>
      <p className="mt-4 text-lg text-stone-600">
        The page you are looking for does not exist.
      </p>
      <Link
        href="/"
        className="mt-8 inline-block rounded-md bg-accent px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-accent-hover"
      >
        Back to home
      </Link>
    </main>
  );
}
