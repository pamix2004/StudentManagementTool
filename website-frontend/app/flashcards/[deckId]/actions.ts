"use server";

import {
  answerFlashcard,
  createFlashcard,
  deleteFlashcard,
  updateFlashcard,
  type AnswerFlashcardResult,
  type CreateFlashcardResult,
  type DeleteFlashcardResult,
  type UpdateFlashcardResult,
} from "@/lib/api/flashcards";

// Same limit as in the backend.
const MAX_SIDE_LENGTH = 10000;

// Returns an error message when one of the sides is empty or too long, otherwise null.
// The sides are expected to be trimmed already.
function checkSides(front: string, back: string): string | null {
  if (front === "" || back === "") {
    return "Both sides of the flashcard need some text.";
  }
  if (front.length > MAX_SIDE_LENGTH || back.length > MAX_SIDE_LENGTH) {
    return `Each side can be at most ${MAX_SIDE_LENGTH} characters long.`;
  }
  return null;
}

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
// The checks repeat the ones in the modal, because a server action can also be called directly.
export async function createFlashcardAction(deckId: number, front: string, back: string): Promise<CreateFlashcardResult> {
  const trimmedFront = front.trim();
  const trimmedBack = back.trim();
  const errorMessage = checkSides(trimmedFront, trimmedBack);
  if (errorMessage !== null) {
    return { ok: false, message: errorMessage };
  }

  return createFlashcard(deckId, trimmedFront, trimmedBack);
}

export async function updateFlashcardAction(
  deckId: number,
  flashcardId: number,
  front: string,
  back: string,
): Promise<UpdateFlashcardResult> {
  const trimmedFront = front.trim();
  const trimmedBack = back.trim();
  const errorMessage = checkSides(trimmedFront, trimmedBack);
  if (errorMessage !== null) {
    return { ok: false, message: errorMessage };
  }

  return updateFlashcard(deckId, flashcardId, trimmedFront, trimmedBack);
}

export async function deleteFlashcardAction(deckId: number, flashcardId: number): Promise<DeleteFlashcardResult> {
  return deleteFlashcard(deckId, flashcardId);
}

export async function answerFlashcardAction(
  deckId: number,
  flashcardId: number,
  correct: boolean,
): Promise<AnswerFlashcardResult> {
  return answerFlashcard(deckId, flashcardId, correct);
}
