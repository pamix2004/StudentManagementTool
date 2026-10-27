import { unstable_rethrow } from "next/navigation";
import { fetchApi } from "@/lib/apiClient";
import type { Note } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type GetNotesResult =
  | { ok: true; notes: Note[] }
  | { ok: false; message: string };

export async function getNotes(): Promise<GetNotesResult> {
  let response: Response;
  try {
    // fetchApi already redirects on 401 and shows the forbidden page on 403.
    response = await fetchApi(`${API_URL}/core-service/note`);
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not load notes. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, notes: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "User not found." };
  }

  return { ok: false, message: `Could not load notes (status ${response.status}).` };
}

export type CreateNoteResult =
  | { ok: true; note: Note }
  | { ok: false; message: string };

export async function createNote(body: string, position: string): Promise<CreateNoteResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/note`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body, position }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the note. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, note: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "User not found." };
  }

  if (response.status === 409) {
    return { ok: false, message: "Another note already has this position. Please reload the page and try again." };
  }

  if (response.status >= 400 && response.status < 500) {
    const text = (await response.text()).trim();
    return { ok: false, message: text || "Please check the entered note." };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
