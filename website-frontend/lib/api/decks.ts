import { unstable_rethrow } from "next/navigation";
import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import type { Deck } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type GetDecksResult =
  | { ok: true; decks: Deck[] }
  | { ok: false; message: string };

// Returns all flashcard decks of the logged-in user, oldest first.
// GET /core-service/deck
export async function getDecks(): Promise<GetDecksResult> {
  let response: Response;
  try {
    // fetchApi already redirects on 401 and shows the forbidden page on 403.
    response = await fetchApi(`${API_URL}/core-service/deck`);
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not load decks. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, decks: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "User not found." };
  }

  return { ok: false, message: "Could not load decks. Please try again later." };
}

export type CreateDeckResult =
  | { ok: true; deck: Deck }
  | { ok: false; message: string };

// Creates a new deck for the logged-in user.
// POST /core-service/deck with { "title": "..." }, returns 201 with the created DeckDto.
export async function createDeck(title: string): Promise<CreateDeckResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/deck`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not create the deck. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, deck: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "User not found." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The deck was rejected.");
    return { ok: false, message: `Could not create the deck: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type GetDeckResult =
  | { ok: true; deck: Deck }
  | { ok: false; message: string };

// Returns one deck of the logged-in user, e.g. to show its title on the deck page.
// GET /core-service/deck/{deckId}, 404 if the deck does not exist or belongs to someone else.
export async function getDeck(deckId: number): Promise<GetDeckResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/deck/${deckId}`);
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not load the deck. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, deck: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This deck was not found." };
  }

  return { ok: false, message: "Could not load the deck. Please try again later." };
}
