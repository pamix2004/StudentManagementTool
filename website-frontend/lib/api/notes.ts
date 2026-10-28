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

export async function createNote(title: string, body: string, position: string): Promise<CreateNoteResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/note`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, body, position }),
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
    return { ok: false, message: await readErrorMessage(response, "Please check the entered note.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type UpdateNotePositionResult =
  | { ok: true; note: Note }
  | { ok: false; message: string };

// Saves the new position of a single dragged note.
export async function updateNotePosition(noteId: number, position: string): Promise<UpdateNotePositionResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/note/${noteId}/position`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ position }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the new order. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, note: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This note no longer exists. Please reload the page." };
  }

  if (response.status === 409) {
    return { ok: false, message: "The order of your notes is out of date. Please reload the page and try again." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The new position was rejected.");
    return { ok: false, message: `Could not save the new order: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type UpdateNoteResult =
  | { ok: true; note: Note }
  | { ok: false; message: string };

export async function updateNoteTitle(noteId: number, title: string): Promise<UpdateNoteResult> {
  return patchNoteText(noteId, "title", title);
}

export async function updateNoteBody(noteId: number, body: string): Promise<UpdateNoteResult> {
  return patchNoteText(noteId, "body", body);
}

// Title and body are saved by separate endpoints that work the same way:
// PATCH /core-service/note/{noteId}/title with { "title": "..." }, and the same for body.
async function patchNoteText(noteId: number, field: "title" | "body", value: string): Promise<UpdateNoteResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/note/${noteId}/${field}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the note. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, note: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This note no longer exists. Please reload the page." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The change was rejected.");
    return { ok: false, message: `Could not save the note: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

// Spring Boot error responses are JSON like { "status": 400, "message": "..." }.
async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const data = await response.json();
    if (typeof data.message === "string" && data.message.trim()) {
      return data.message;
    }
  } catch {
    // Body was empty or not JSON.
  }
  return fallback;
}
