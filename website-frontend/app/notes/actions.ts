"use server";

import { createNote, type CreateNoteResult } from "@/lib/api/notes";

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
export async function createNoteAction(body: string, position: string): Promise<CreateNoteResult> {
  const trimmed = body.trim();
  if (!trimmed) {
    return { ok: false, message: "The note cannot be empty." };
  }

  return createNote(trimmed, position);
}
