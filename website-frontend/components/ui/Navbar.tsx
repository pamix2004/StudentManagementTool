import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { isTokenNotExpired } from "@/lib/jwt";

const navLinks = [
  { href: "/kanban-module", label: "Kanban" },
  { href: "/pomodoro", label: "Pomodoro" },
  { href: "/notes", label: "Notes" },
  { href: "/flashcards", label: "Flashcards" },
  { href: "/statistics", label: "Statistics" },
  { href: "/test", label: "Test API" },
  { href: "/testForAuthenticatedUser", label: "Test Auth API" },
];

async function UserStatus() {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  if (token && isTokenNotExpired(token)) {
    return (
      <div className="flex items-center gap-3">
        <span className="text-stone-800">Hello!</span>
        {/* Plain form POST (no Server Action) so logout triggers a full page load, see app/logout/route.ts. */}
        <form method="post" action="/logout">
          <button
            type="submit"
            className="rounded-md border border-peach px-3 py-1.5 text-stone-800 transition-colors duration-200 hover:bg-peach"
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
        className="rounded-md bg-accent px-3 py-1.5 text-white transition-colors duration-200 hover:bg-accent-hover"
      >
        Log in
      </Link>
      <Link
        href="/register"
        className="rounded-md border border-peach px-3 py-1.5 text-stone-800 transition-colors duration-200 hover:bg-peach"
      >
        Register
      </Link>
    </div>
  );
}

export function Navbar() {
  return (
    <header className="border-b border-peach bg-sand">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-semibold text-stone-800">
          Praca Inż
        </Link>
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-stone-600">
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="transition-colors duration-200 hover:text-stone-900"
              >
                {link.label}
              </Link>
            </li>
          ))}
          <li>
            <Suspense fallback={<span className="text-stone-600">…</span>}>
              <UserStatus />
            </Suspense>
          </li>
        </ul>
      </nav>
    </header>
  );
}
