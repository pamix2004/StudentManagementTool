"use server";

import { revalidatePath } from "next/cache";
import {
  createDeck,
  deleteDeck,
  updateDeck,
  type CreateDeckResult,
  type DeleteDeckResult,
  type UpdateDeckResult,
} from "@/lib/api/decks";

// Same limit as the title column in the backend.
const MAX_DECK_TITLE_LENGTH = 255;

// Returns an error message when the title is empty or too long, otherwise null.
// The title is expected to be trimmed already.
function checkTitle(title: string): string | null {
  if (title === "") {
    return "The deck needs a title.";
  }
  if (title.length > MAX_DECK_TITLE_LENGTH) {
    return `The title can be at most ${MAX_DECK_TITLE_LENGTH} characters long.`;
  }
  return null;
}

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
// The checks repeat the ones in the modal, because a server action can also be called directly.
export async function createDeckAction(title: string): Promise<CreateDeckResult> {
  const trimmedTitle = title.trim();
  const errorMessage = checkTitle(trimmedTitle);
  if (errorMessage !== null) {
    return { ok: false, message: errorMessage };
  }

  const result = await createDeck(trimmedTitle);
  if (result.ok) {
    // The deck list renders the decks it gets from the server, so it has to be re-rendered with the new deck.
    revalidatePath("/flashcards");
  }
  return result;
}

export async function updateDeckAction(deckId: number, title: string): Promise<UpdateDeckResult> {
  const trimmedTitle = title.trim();
  const errorMessage = checkTitle(trimmedTitle);
  if (errorMessage !== null) {
    return { ok: false, message: errorMessage };
  }

  const result = await updateDeck(deckId, trimmedTitle);
  if (result.ok) {
    // The deck list shows the titles, so its cached copy in the browser is thrown away.
    revalidatePath("/flashcards");
  }
  return result;
}

export async function deleteDeckAction(deckId: number): Promise<DeleteDeckResult> {
  const result = await deleteDeck(deckId);
  if (result.ok) {
    // Otherwise going back to the deck list could still show the deleted deck.
    revalidatePath("/flashcards");
  }
  return result;
}
