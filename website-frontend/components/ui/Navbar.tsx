import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { isTokenNotExpired } from "@/lib/jwt";
import { logoutAction } from "@/app/logout/actions";

const navLinks = [
  { href: "/tasks", label: "Kanban" },
  { href: "/pomodoro", label: "Pomodoro" },
  { href: "/notes", label: "Notes" },
  { href: "/flashcards", label: "Flashcards" },
  { href: "/statistics", label: "Statistics" },
  { href: "/test", label: "Test API" },
  { href: "/testForAuthenticatedUser", label: "Test Auth API" },
];

/**
 * Shows a greeting if the auth_token cookie holds a non-expired JWT.
 * The token is not verified here - the gateway does that on API calls.
 */
async function UserStatus() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  if (token && isTokenNotExpired(token)) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-slate-100">Hello!</span>
        {/* A plain form posting to a Server Action - works without client-side JavaScript */}
        <form action={logoutAction}>
          <button
            type="submit"
            className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-100 transition-colors duration-200 hover:bg-slate-700"
          >
            Log out
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/login"
        className="rounded-md bg-blue-600 px-3 py-1.5 text-slate-100 transition-colors duration-200 hover:bg-blue-500"
      >
        Log in
      </Link>
      <Link
        href="/register"
        className="rounded-md border border-slate-700 px-3 py-1.5 text-slate-100 transition-colors duration-200 hover:bg-slate-700"
      >
        Register
      </Link>
    </div>
  );
}

export function Navbar() {
  return (
    <header className="border-b border-slate-700 bg-slate-800">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-semibold text-slate-100">
          Praca Inż
        </Link>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-400">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="transition-colors duration-200 hover:text-slate-100"
              >
                {link.label}
              </Link>
            </li>
          ))}
          <li>
            {/* Reading cookies makes this part request-time, so with cacheComponents
                it must be inside Suspense; the rest of the navbar stays static */}
            <Suspense fallback={<span className="text-slate-400">…</span>}>
              <UserStatus />
            </Suspense>
          </li>
        </ul>
      </nav>
    </header>
  );
}
