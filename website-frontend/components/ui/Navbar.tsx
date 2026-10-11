import Link from "next/link";
import { TestRequestLinks } from "./TestRequestLinks";

const navLinks = [
  { href: "/tasks", label: "Kanban" },
  { href: "/pomodoro", label: "Pomodoro" },
  { href: "/notes", label: "Notes" },
  { href: "/flashcards", label: "Flashcards" },
  { href: "/statistics", label: "Statistics" },
  { href: "/test", label: "Test API" },
  { href: "/testForAuthenticatedUser", label: "Test Auth API" },
];

export function Navbar() {
  return (
    <header className="border-b border-slate-700 bg-slate-800">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="text-lg font-semibold text-slate-100">
          StudyFlow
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
        </ul>
      </nav>
    </header>
  );
}