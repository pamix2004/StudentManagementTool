"use client";

// Client component because it keeps the list of flashcards and whether the "New flashcard" modal is open.

import { useState } from "react";
import CreateFlashcardModal from "@/components/features/CreateFlashcardModal";
import type { Flashcard } from "@/lib/types";

export default function FlashcardsList({ deckId, flashcards }: { deckId: number; flashcards: Flashcard[] }) {
  const [flashcardList, setFlashcardList] = useState<Flashcard[]>(flashcards);
  const [modalOpen, setModalOpen] = useState(false);

  function handleCreated(newFlashcard: Flashcard): void {
    const updated: Flashcard[] = [];
    for (const flashcard of flashcardList) {
      updated.push(flashcard);
    }
    updated.push(newFlashcard);
    setFlashcardList(updated);
    setModalOpen(false);
  }

  let list;
  if (flashcardList.length === 0) {
    list = <p className="text-stone-500">This deck has no flashcards yet. Add the first one.</p>;
  } else {
    list = (
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {flashcardList.map(function (flashcard) {
          return (
            <li key={flashcard.id} className="flex flex-col rounded-md border border-peach bg-sand shadow-sm">
              <div className="p-3">
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-stone-500">Front</p>
                {/* pre-wrap keeps the line breaks the user typed. */}
                <p className="whitespace-pre-wrap break-words text-stone-800">{flashcard.front}</p>
              </div>
              <div className="border-t border-peach p-3">
                <p className="mb-1 text-xs font-medium uppercase tracking-wide text-stone-500">Back</p>
                <p className="whitespace-pre-wrap break-words text-stone-600">{flashcard.back}</p>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  let modal = null;
  if (modalOpen) {
    modal = <CreateFlashcardModal deckId={deckId} onCreated={handleCreated} onClose={() => setModalOpen(false)} />;
  }

  let countLabel: string;
  if (flashcardList.length === 1) {
    countLabel = "1 flashcard";
  } else {
    countLabel = `${flashcardList.length} flashcards`;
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
          New flashcard
        </button>
      </div>
      {list}
      {modal}
    </div>
  );
}
