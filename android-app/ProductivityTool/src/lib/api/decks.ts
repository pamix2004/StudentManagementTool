import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";
import type { Deck } from "@/lib/types";

const DECKS_URL = `${API_URL}/core-service/deck`;

export type GetDecksResult =
  | { ok: true; decks: Deck[] }
  | { ok: false; message: string };

// GET /core-service/deck returns all decks of the logged in user, oldest first.
export async function getDecks(): Promise<GetDecksResult> {
  let response: Response;
  try {
    response = await fetchApi(DECKS_URL);
  } catch {
    return { ok: false, message: "Could not load decks. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, decks: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  return { ok: false, message: `Could not load decks (status ${response.status}).` };
}

export type SaveDeckResult =
  | { ok: true; deck: Deck }
  | { ok: false; message: string };

// POST /core-service/deck with { "title": "..." } answers 201 with the created deck.
export async function createDeck(title: string): Promise<SaveDeckResult> {
  let response: Response;
  try {
    response = await fetchApi(DECKS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title }),
    });
  } catch {
    return { ok: false, message: "Could not create the deck. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, deck: await response.json() };
  }

  return { ok: false, message: await readDeckError(response, "create") };
}

// PATCH /core-service/deck/{deckId} with { "title": "..." } answers with the renamed deck.
export async function renameDeck(deckId: number, title: string): Promise<SaveDeckResult> {
  let response: Response;
  try {
    response = await fetchApi(`${DECKS_URL}/${deckId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title }),
    });
  } catch {
    return { ok: false, message: "Could not rename the deck. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, deck: await response.json() };
  }

  return { ok: false, message: await readDeckError(response, "rename") };
}

export type DeleteDeckResult = { ok: true } | { ok: false; message: string };

// DELETE /core-service/deck/{deckId} answers 204. The flashcards of the deck are deleted too.
export async function deleteDeck(deckId: number): Promise<DeleteDeckResult> {
  let response: Response;
  try {
    response = await fetchApi(`${DECKS_URL}/${deckId}`, { method: "DELETE" });
  } catch {
    return { ok: false, message: "Could not delete the deck. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  return { ok: false, message: await readDeckError(response, "delete") };
}

async function readDeckError(response: Response, action: "create" | "rename" | "delete"): Promise<string> {
  if (response.status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (response.status === 404) {
    return "This deck no longer exists. Please refresh the list.";
  }

  // Other 4xx answers mean the title was rejected, the backend message says why (for example an empty title).
  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The deck was rejected.");
    return `Could not ${action} the deck: ${reason}`;
  }

  return "Something went wrong on the server. Please try again later.";
}
