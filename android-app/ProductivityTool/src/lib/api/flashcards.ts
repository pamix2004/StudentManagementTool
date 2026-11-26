import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";
import type { Flashcard } from "@/lib/types";

// Flashcards always belong to a deck, so they are reached through the deck's path.
function flashcardsUrl(deckId: number): string {
  return `${API_URL}/core-service/deck/${deckId}/flashcards`;
}

export type GetFlashcardsResult =
  | { ok: true; flashcards: Flashcard[] }
  | { ok: false; message: string };

// GET /core-service/deck/{deckId}/flashcards returns all flashcards of the deck, oldest first.
// 404 if the deck does not belong to the user.
export async function getFlashcards(deckId: number): Promise<GetFlashcardsResult> {
  let response: Response;
  try {
    response = await fetchApi(flashcardsUrl(deckId));
  } catch {
    return { ok: false, message: "Could not load flashcards. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, flashcards: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This deck was not found. It may have been deleted." };
  }

  return { ok: false, message: `Could not load flashcards (status ${response.status}).` };
}

export type SaveFlashcardResult =
  | { ok: true; flashcard: Flashcard }
  | { ok: false; message: string };

// POST /core-service/deck/{deckId}/flashcards with { "front": "...", "back": "..." } answers 201 with the created flashcard.
export async function createFlashcard(deckId: number, front: string, back: string): Promise<SaveFlashcardResult> {
  let response: Response;
  try {
    response = await fetchApi(flashcardsUrl(deckId), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ front: front, back: back }),
    });
  } catch {
    return { ok: false, message: "Could not create the flashcard. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, flashcard: await response.json() };
  }

  return { ok: false, message: await readFlashcardError(response, "create the flashcard") };
}

// Replaces the front and back of a flashcard, the answer counters stay the same.
// PATCH /core-service/deck/{deckId}/flashcards/{flashcardId} with { "front": "...", "back": "..." } answers with the updated flashcard.
export async function updateFlashcard(
  deckId: number,
  flashcardId: number,
  front: string,
  back: string,
): Promise<SaveFlashcardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${flashcardsUrl(deckId)}/${flashcardId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ front: front, back: back }),
    });
  } catch {
    return { ok: false, message: "Could not save the flashcard. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, flashcard: await response.json() };
  }

  return { ok: false, message: await readFlashcardError(response, "save the flashcard") };
}

// Saves one answer given while learning, the backend increases correctAnswers or incorrectAnswers by 1.
// POST /core-service/deck/{deckId}/flashcards/{flashcardId}/answers with { "correct": true } answers with the
// flashcard holding the new counters.
export async function answerFlashcard(
  deckId: number,
  flashcardId: number,
  correct: boolean,
): Promise<SaveFlashcardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${flashcardsUrl(deckId)}/${flashcardId}/answers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correct: correct }),
    });
  } catch {
    return { ok: false, message: "Could not save the answer. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, flashcard: await response.json() };
  }

  return { ok: false, message: await readFlashcardError(response, "save the answer") };
}

export type DeleteFlashcardResult = { ok: true } | { ok: false; message: string };

// DELETE /core-service/deck/{deckId}/flashcards/{flashcardId} answers 204 No Content.
export async function deleteFlashcard(deckId: number, flashcardId: number): Promise<DeleteFlashcardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${flashcardsUrl(deckId)}/${flashcardId}`, { method: "DELETE" });
  } catch {
    return { ok: false, message: "Could not delete the flashcard. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  return { ok: false, message: await readFlashcardError(response, "delete the flashcard") };
}

// action is put into the message, e.g. "save the answer".
async function readFlashcardError(response: Response, action: string): Promise<string> {
  if (response.status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (response.status === 404) {
    return "This flashcard or its deck no longer exists. Please refresh the list.";
  }

  // Other 4xx answers mean the flashcard was rejected, the backend message says why (for example an empty side).
  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The request was rejected.");
    return `Could not ${action}: ${reason}`;
  }

  return "Something went wrong on the server. Please try again later.";
}
