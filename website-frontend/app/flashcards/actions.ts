"use server";

import { createDeck, type CreateDeckResult } from "@/lib/api/decks";

// Same limit as the title column in the backend.
const MAX_DECK_TITLE_LENGTH = 255;

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
// The checks repeat the ones in the modal, because a server action can also be called directly.
export async function createDeckAction(title: string): Promise<CreateDeckResult> {
  const trimmedTitle = title.trim();
  if (trimmedTitle === "") {
    return { ok: false, message: "The deck needs a title." };
  }
  if (trimmedTitle.length > MAX_DECK_TITLE_LENGTH) {
    return { ok: false, message: `The title can be at most ${MAX_DECK_TITLE_LENGTH} characters long.` };
  }

  return createDeck(trimmedTitle);
}
