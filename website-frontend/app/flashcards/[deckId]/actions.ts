"use server";

import { createFlashcard, type CreateFlashcardResult } from "@/lib/api/flashcards";

// Same limit as in the backend.
const MAX_SIDE_LENGTH = 10000;

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
// The checks repeat the ones in the modal, because a server action can also be called directly.
export async function createFlashcardAction(deckId: number, front: string, back: string): Promise<CreateFlashcardResult> {
  const trimmedFront = front.trim();
  const trimmedBack = back.trim();
  if (trimmedFront === "" || trimmedBack === "") {
    return { ok: false, message: "Both sides of the flashcard need some text." };
  }
  if (trimmedFront.length > MAX_SIDE_LENGTH || trimmedBack.length > MAX_SIDE_LENGTH) {
    return { ok: false, message: `Each side can be at most ${MAX_SIDE_LENGTH} characters long.` };
  }

  return createFlashcard(deckId, trimmedFront, trimmedBack);
}
