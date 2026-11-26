"use client";

// Client component because it keeps the list of flashcards and which modal is open.

import { useState } from "react";
import CreateFlashcardModal from "@/components/features/CreateFlashcardModal";
import EditFlashcardModal from "@/components/features/EditFlashcardModal";
import DeleteFlashcardModal from "@/components/features/DeleteFlashcardModal";
import ModalForLearningFlashcards from "@/components/ui/ModalForLearningFlashcards";
import type { Flashcard } from "@/lib/types";

export default function FlashcardsList({ deckId, flashcards }: { deckId: number; flashcards: Flashcard[] }) {
  const [flashcardList, setFlashcardList] = useState<Flashcard[]>(flashcards);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  // The flashcard shown in the "Edit flashcard" modal, or null when the modal is closed.
  const [editedFlashcard, setEditedFlashcard] = useState<Flashcard | null>(null);
  // The flashcard shown in the "Delete flashcard" confirmation, or null when it is closed.
  const [deletedFlashcard, setDeletedFlashcard] = useState<Flashcard | null>(null);
  const [learningOpen, setLearningOpen] = useState(false);

  function handleCreated(newFlashcard: Flashcard): void {
    const updated: Flashcard[] = [];
    for (const flashcard of flashcardList) {
      updated.push(flashcard);
    }
    updated.push(newFlashcard);
    setFlashcardList(updated);
    setCreateModalOpen(false);
  }

  // Replaces the old version of the flashcard with the one returned by the backend.
  function handleSaved(savedFlashcard: Flashcard): void {
    const updated: Flashcard[] = [];
    for (const flashcard of flashcardList) {
      if (flashcard.id === savedFlashcard.id) {
        updated.push(savedFlashcard);
      } else {
        updated.push(flashcard);
      }
    }
    setFlashcardList(updated);
    setEditedFlashcard(null);
  }

  // Updates the answer counters of a flashcard after the learning modal saved an answer.
  // The updater function form of setState is used on purpose: several answers can be saved
  // quickly one after another, and each update must start from the newest list, not from
  // the list that existed when the request was sent.
  function handleAnswerSaved(savedFlashcard: Flashcard): void {
    setFlashcardList(function (previousList: Flashcard[]): Flashcard[] {
      const updated: Flashcard[] = [];
      for (const flashcard of previousList) {
        if (flashcard.id === savedFlashcard.id) {
          updated.push(savedFlashcard);
        } else {
          updated.push(flashcard);
        }
      }
      return updated;
    });
  }

  // Removes the flashcard from the list after the backend deleted it.
  function handleDeleted(deletedFlashcardId: number): void {
    const updated: Flashcard[] = [];
    for (const flashcard of flashcardList) {
      if (flashcard.id !== deletedFlashcardId) {
        updated.push(flashcard);
      }
    }
    setFlashcardList(updated);
    setDeletedFlashcard(null);
  }

  let list;
  if (flashcardList.length === 0) {
    list = <p className="text-stone-500">This deck has no flashcards yet. Add the first one.</p>;
  } else {
    list = (
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {flashcardList.map(function (flashcard) {
          return (
            // "relative" lets the delete button be placed in the top-right corner of the card.
            <li key={flashcard.id} className="relative">
              {/* The whole card is a button, so it can also be opened with the keyboard. */}
              <button
                type="button"
                onClick={() => setEditedFlashcard(flashcard)}
                title="Edit flashcard"
                className="flex h-full w-full flex-col rounded-md border border-peach bg-sand text-left shadow-sm transition-colors duration-200 hover:border-accent focus-visible:border-accent focus-visible:outline-none"
              >
                {/* Extra right padding, so the text does not go under the delete button. */}
                <div className="w-full p-3 pr-10">
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-stone-500">Front</p>
                  {/* pre-wrap keeps the line breaks the user typed. */}
                  <p className="whitespace-pre-wrap break-words text-stone-800">{flashcard.front}</p>
                </div>
                <div className="w-full border-t border-peach p-3">
                  <p className="mb-1 text-xs font-medium uppercase tracking-wide text-stone-500">Back</p>
                  <p className="whitespace-pre-wrap break-words text-stone-600">{flashcard.back}</p>
                </div>
                {/* mt-auto keeps the counters at the bottom when cards in one row have different heights. */}
                <div className="mt-auto flex w-full gap-4 border-t border-peach px-3 py-2 text-xs">
                  <span className="text-green-700">Correct: {flashcard.correctAnswers}</span>
                  <span className="text-red-700">Incorrect: {flashcard.incorrectAnswers}</span>
                </div>
              </button>
              {/* Separate from the card button, because a button cannot be placed inside another button. */}
              <button
                type="button"
                onClick={() => setDeletedFlashcard(flashcard)}
                title="Delete flashcard"
                aria-label="Delete flashcard"
                className="absolute right-2 top-2 rounded p-1.5 text-stone-500 transition-colors duration-200 hover:bg-peach hover:text-red-700 focus-visible:text-red-700 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
              >
                <TrashIcon />
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  let modal = null;
  if (createModalOpen) {
    modal = <CreateFlashcardModal deckId={deckId} onCreated={handleCreated} onClose={() => setCreateModalOpen(false)} />;
  } else if (editedFlashcard !== null) {
    modal = (
      <EditFlashcardModal
        // A new key for every flashcard, so the form starts with that flashcard's text.
        key={editedFlashcard.id}
        flashcard={editedFlashcard}
        onSaved={handleSaved}
        onClose={() => setEditedFlashcard(null)}
      />
    );
  } else if (learningOpen) {
    modal = (
      <ModalForLearningFlashcards
        flashcards={flashcardList}
        onAnswerSaved={handleAnswerSaved}
        onClose={() => setLearningOpen(false)}
      />
    );
  } else if (deletedFlashcard !== null) {
    modal = (
      <DeleteFlashcardModal
        key={deletedFlashcard.id}
        flashcard={deletedFlashcard}
        onDeleted={handleDeleted}
        onClose={() => setDeletedFlashcard(null)}
      />
    );
  }

  let countLabel: string;
  if (flashcardList.length === 0) {
    countLabel = "0 flashcards";
  } else if (flashcardList.length === 1) {
    countLabel = "1 flashcard. Click it to edit.";
  } else {
    countLabel = `${flashcardList.length} flashcards. Click one to edit it.`;
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="text-sm text-stone-600">{countLabel}</p>
        <div className="flex gap-2">
          {/* Disabled for an empty deck, because there is nothing to learn yet. */}
          <button
            type="button"
            onClick={() => setLearningOpen(true)}
            disabled={flashcardList.length === 0}
            className="rounded-md border border-peach bg-sand px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50"
          >
            Learn
          </button>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover"
          >
            New flashcard
          </button>
        </div>
      </div>
      {list}
      {modal}
    </div>
  );
}

// Trash bin icon (outline style), drawn with SVG so no icon library is needed.
function TrashIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}
