"use client";

// Client component only because of the open/closed toggle. The tag list itself
// is rendered on the server and passed in as children.

import { useState } from "react";

// The outer <aside> stretches to the full page height (background + border),
// the inner div is sticky so the tags stay visible while the page scrolls.
const asideClass =
  "shrink-0 border-b border-peach bg-sand md:border-b-0 md:border-r";
const innerClass = "md:sticky md:top-0 md:max-h-screen md:overflow-y-auto";

export default function TagsSidebar({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(true);

  if (!open) {
    return (
      <aside className={asideClass}>
        <div className={innerClass}>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-expanded={false}
            aria-controls="tags-sidebar"
            className="w-full px-4 py-2 text-left text-sm font-medium transition-colors duration-200 hover:bg-peach md:w-auto md:px-2 md:py-3 md:[writing-mode:vertical-rl]"
          >
            Show tags
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside id="tags-sidebar" className={`${asideClass} md:w-56`}>
      <div className={`${innerClass} motion-safe:animate-[fade-in_150ms_ease-out]`}>
        <div className="flex items-center justify-between border-b border-peach px-3 py-2">
          <h2 className="text-sm font-semibold">Tags</h2>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-expanded={true}
            aria-controls="tags-sidebar"
            className="rounded px-2 py-0.5 text-sm text-stone-600 transition-colors duration-200 hover:bg-peach hover:text-stone-800"
          >
            Hide
          </button>
        </div>
        <div className="px-3 py-2 text-sm">{children}</div>
      </div>
    </aside>
  );
}
