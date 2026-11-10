"use client";

// Client component because it keeps whether the "New deck" modal is open.

import { useState } from "react";
import Link from "next/link";
import CreateDeckModal from "@/components/features/CreateDeckModal";
import type { Deck } from "@/lib/types";

// The decks are rendered straight from the prop and never copied into state.
// Next.js keeps this page alive (hidden) when the user goes to a deck page, so a copy in useState
// would keep showing old data after a deck is created, renamed or deleted.
// The server actions call revalidatePath("/flashcards"), which sends a fresh "decks" prop.
export default function DecksList({ decks }: { decks: Deck[] }) {
  const [modalOpen, setModalOpen] = useState(false);

  function handleCreated(): void {
    // No need to add the deck here: createDeckAction revalidates this page and the new deck arrives in "decks".
    setModalOpen(false);
  }

  let list;
  if (decks.length === 0) {
    list = <p className="text-stone-500">No decks yet. Create one to start adding flashcards.</p>;
  } else {
    list = (
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {decks.map(function (deck) {
          return (
            <li key={deck.id}>
              {/* The whole card is a link to the deck page with its flashcards. */}
              <Link
                href={`/flashcards/${deck.id}`}
                className="block h-full rounded-md border border-peach bg-sand p-4 shadow-sm transition-colors duration-200 hover:border-accent focus-visible:border-accent focus-visible:outline-none"
              >
                <h2 className="break-words font-medium text-stone-800">{deck.title}</h2>
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  let modal = null;
  if (modalOpen) {
    modal = <CreateDeckModal onCreated={handleCreated} onClose={() => setModalOpen(false)} />;
  }

  let countLabel: string;
  if (decks.length === 1) {
    countLabel = "1 deck";
  } else {
    countLabel = `${decks.length} decks`;
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="text-sm text-stone-600">{countLabel}</p>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover"
        >
          New deck
        </button>
      </div>
      {list}
      {modal}
    </div>
  );
}
