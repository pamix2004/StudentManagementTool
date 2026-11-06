"use client";

// Client component because it keeps the list of decks and whether the "New deck" modal is open.

import { useState } from "react";
import CreateDeckModal from "@/components/features/CreateDeckModal";
import type { Deck } from "@/lib/types";

export default function DecksList({ decks }: { decks: Deck[] }) {
  const [deckList, setDeckList] = useState<Deck[]>(decks);
  const [modalOpen, setModalOpen] = useState(false);

  function handleCreated(newDeck: Deck): void {
    const updated: Deck[] = [];
    for (const deck of deckList) {
      updated.push(deck);
    }
    updated.push(newDeck);
    setDeckList(updated);
    setModalOpen(false);
  }

  let list;
  if (deckList.length === 0) {
    list = <p className="text-stone-500">No decks yet. Create one to start adding flashcards.</p>;
  } else {
    list = (
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {deckList.map(function (deck) {
          return (
            <li
              key={deck.id}
              className="rounded-md border border-peach bg-sand p-4 shadow-sm transition-colors duration-200 hover:border-accent"
            >
              <h2 className="break-words font-medium text-stone-800">{deck.title}</h2>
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
  if (deckList.length === 1) {
    countLabel = "1 deck";
  } else {
    countLabel = `${deckList.length} decks`;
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
