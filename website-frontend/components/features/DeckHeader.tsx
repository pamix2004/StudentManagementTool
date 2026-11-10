"use client";

// Client component because it keeps the current title and which modal is open,
// and it needs the router to leave the page after the deck is deleted.

import { useState } from "react";
import { useRouter } from "next/navigation";
import RenameDeckModal from "@/components/features/RenameDeckModal";
import DeleteDeckModal from "@/components/features/DeleteDeckModal";
import type { Deck } from "@/lib/types";

const secondaryButtonClass =
  "rounded-md border border-peach bg-sand px-2.5 py-1 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach";

type OpenModal = "none" | "rename" | "delete";

// The deck title with the "Rename" and "Delete deck" buttons, shown above the flashcards.
export default function DeckHeader({ deck }: { deck: Deck }) {
  const router = useRouter();
  const [currentDeck, setCurrentDeck] = useState<Deck>(deck);
  const [openModal, setOpenModal] = useState<OpenModal>("none");

  function handleRenamed(renamedDeck: Deck): void {
    setCurrentDeck(renamedDeck);
    setOpenModal("none");
  }

  function handleDeleted(): void {
    // replace instead of push, so the browser's back button does not lead to the deleted deck.
    router.replace("/flashcards");
  }

  let modal = null;
  if (openModal === "rename") {
    modal = <RenameDeckModal deck={currentDeck} onSaved={handleRenamed} onClose={() => setOpenModal("none")} />;
  } else if (openModal === "delete") {
    modal = <DeleteDeckModal deck={currentDeck} onDeleted={handleDeleted} onClose={() => setOpenModal("none")} />;
  }

  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <h1 className="min-w-0 break-words text-xl font-semibold text-stone-800">{currentDeck.title}</h1>
      <div className="flex gap-2">
        <button type="button" onClick={() => setOpenModal("rename")} className={secondaryButtonClass}>
          Rename
        </button>
        <button
          type="button"
          onClick={() => setOpenModal("delete")}
          className={`${secondaryButtonClass} hover:text-red-700`}
        >
          Delete deck
        </button>
      </div>
      {modal}
    </div>
  );
}
