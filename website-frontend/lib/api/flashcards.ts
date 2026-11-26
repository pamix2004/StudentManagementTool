import { unstable_rethrow } from "next/navigation";
import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import type { Flashcard } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type GetFlashcardsResult =
  | { ok: true; flashcards: Flashcard[] }
  | { ok: false; message: string };

// Returns all flashcards of one deck, oldest first.
// GET /core-service/deck/{deckId}/flashcards, 404 if the deck does not belong to the user.
export async function getFlashcards(deckId: number): Promise<GetFlashcardsResult> {
  let response: Response;
  try {
    // fetchApi already redirects on 401 and shows the forbidden page on 403.
    response = await fetchApi(`${API_URL}/core-service/deck/${deckId}/flashcards`);
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not load flashcards. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, flashcards: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This deck was not found." };
  }

  return { ok: false, message: "Could not load flashcards. Please try again later." };
}

export type CreateFlashcardResult =
  | { ok: true; flashcard: Flashcard }
  | { ok: false; message: string };

// Adds a flashcard to a deck.
// POST /core-service/deck/{deckId}/flashcards with { "front": "...", "back": "..." },
// returns 201 with the created FlashcardDto.
export async function createFlashcard(deckId: number, front: string, back: string): Promise<CreateFlashcardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/deck/${deckId}/flashcards`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ front: front, back: back }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not create the flashcard. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, flashcard: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This deck was not found. It may have been deleted." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The flashcard was rejected.");
    return { ok: false, message: `Could not create the flashcard: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type UpdateFlashcardResult =
  | { ok: true; flashcard: Flashcard }
  | { ok: false; message: string };

// Replaces the front and back of a flashcard. The answer counters are not changed.
// PATCH /core-service/deck/{deckId}/flashcards/{flashcardId} with { "front": "...", "back": "..." },
// returns 200 with the updated FlashcardDto.
export async function updateFlashcard(
  deckId: number,
  flashcardId: number,
  front: string,
  back: string,
): Promise<UpdateFlashcardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/deck/${deckId}/flashcards/${flashcardId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ front: front, back: back }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the flashcard. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, flashcard: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This flashcard no longer exists. Please reload the page." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The flashcard was rejected.");
    return { ok: false, message: `Could not save the flashcard: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type AnswerFlashcardResult =
  | { ok: true; flashcard: Flashcard }
  | { ok: false; message: string };

// Saves one answer given while learning. The backend increases correctAnswers or incorrectAnswers by 1.
// POST /core-service/deck/{deckId}/flashcards/{flashcardId}/answers with { "correct": true },
// returns 200 with the FlashcardDto holding the new counters.
export async function answerFlashcard(
  deckId: number,
  flashcardId: number,
  correct: boolean,
): Promise<AnswerFlashcardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/deck/${deckId}/flashcards/${flashcardId}/answers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ correct: correct }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the answer. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, flashcard: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This flashcard no longer exists, so the answer was not saved." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The answer was rejected.");
    return { ok: false, message: `Could not save the answer: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server, the answer was not saved." };
}

export type DeleteFlashcardResult = { ok: true } | { ok: false; message: string };

// Deletes one flashcard from a deck.
// DELETE /core-service/deck/{deckId}/flashcards/{flashcardId}, returns 204 with no body.
export async function deleteFlashcard(deckId: number, flashcardId: number): Promise<DeleteFlashcardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/deck/${deckId}/flashcards/${flashcardId}`, {
      method: "DELETE",
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not delete the flashcard. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 404) {
    return { ok: false, message: "This flashcard no longer exists. Please reload the page." };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
