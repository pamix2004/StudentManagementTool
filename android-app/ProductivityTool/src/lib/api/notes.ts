import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";
import type { Note } from "@/lib/types";

const NOTES_URL = `${API_URL}/core-service/note`;

export type GetNotesResult =
  | { ok: true; notes: Note[] }
  | { ok: false; message: string };

// GET /core-service/note returns all notes of the logged in user.
export async function getNotes(): Promise<GetNotesResult> {
  let response: Response;
  try {
    response = await fetchApi(NOTES_URL);
  } catch {
    return { ok: false, message: "Could not load notes. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, notes: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  return { ok: false, message: `Could not load notes (status ${response.status}).` };
}

export type SaveNoteResult =
  | { ok: true; note: Note }
  | { ok: false; message: string };

// POST /core-service/note with { "title": "...", "body": "...", "position": "..." } answers with the created note.
export async function createNote(title: string, body: string, position: string): Promise<SaveNoteResult> {
  let response: Response;
  try {
    response = await fetchApi(NOTES_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, body, position }),
    });
  } catch {
    return { ok: false, message: "Could not save the note. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, note: await response.json() };
  }

  if (response.status === 409) {
    return { ok: false, message: "Your list of notes is out of date. Please refresh it and try again." };
  }

  return { ok: false, message: await readSaveError(response) };
}

export async function updateNoteTitle(noteId: number, title: string): Promise<SaveNoteResult> {
  return patchNoteText(noteId, "title", title);
}

export async function updateNoteBody(noteId: number, body: string): Promise<SaveNoteResult> {
  return patchNoteText(noteId, "body", body);
}

// Title and body are saved by separate endpoints that work the same way:
// PATCH /core-service/note/{noteId}/title with { "title": "..." }, and the same for body.
// Both answer with the whole updated note.
async function patchNoteText(noteId: number, field: "title" | "body", value: string): Promise<SaveNoteResult> {
  let response: Response;
  try {
    response = await fetchApi(`${NOTES_URL}/${noteId}/${field}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
  } catch {
    return { ok: false, message: "Could not save the note. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, note: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This note no longer exists. Please refresh the list." };
  }

  return { ok: false, message: await readSaveError(response) };
}

async function readSaveError(response: Response): Promise<string> {
  if (response.status === 401) {
    return "Your session has expired. Please log in again.";
  }

  // Other 4xx answers mean the note was rejected, the backend message says why (for example an empty title).
  if (response.status >= 400 && response.status < 500) {
    return readErrorMessage(response, "Please check the entered note.");
  }

  return "Something went wrong on the server. Please try again later.";
}

// Saves the new position of a single dragged note.
// PATCH /core-service/note/{noteId}/position with { "position": "..." } answers with the updated note.
export async function updateNotePosition(noteId: number, position: string): Promise<SaveNoteResult> {
  let response: Response;
  try {
    response = await fetchApi(`${NOTES_URL}/${noteId}/position`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ position }),
    });
  } catch {
    return { ok: false, message: "Could not save the new order. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, note: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This note no longer exists. Please refresh the list." };
  }

  if (response.status === 409) {
    return { ok: false, message: "The order of your notes is out of date. Please refresh the list and try again." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The new position was rejected.");
    return { ok: false, message: `Could not save the new order: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

// Attaches one of the user's tags to a note and answers with the note and its new list of tags.
// PUT /core-service/note/{noteId}/tags/{tagId}. Adding a tag that is already attached is not an error.
export async function addTagToNote(noteId: number, tagId: number): Promise<SaveNoteResult> {
  return changeNoteTag(noteId, tagId, "PUT");
}

// Removes a tag from a note (the tag itself is kept) and answers with the note and its new list of tags.
// DELETE /core-service/note/{noteId}/tags/{tagId}. Removing a tag that is not attached is not an error.
export async function removeTagFromNote(noteId: number, tagId: number): Promise<SaveNoteResult> {
  return changeNoteTag(noteId, tagId, "DELETE");
}

async function changeNoteTag(noteId: number, tagId: number, method: "PUT" | "DELETE"): Promise<SaveNoteResult> {
  const action = method === "PUT" ? "add" : "remove";
  let response: Response;
  try {
    response = await fetchApi(`${NOTES_URL}/${noteId}/tags/${tagId}`, { method });
  } catch {
    return { ok: false, message: `Could not ${action} the tag. Is the server running?` };
  }

  if (response.ok) {
    return { ok: true, note: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  // 404 means either the note or the tag does not exist any more, the backend message says which one.
  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please refresh the list.");
    return { ok: false, message: `Could not ${action} the tag: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type DeleteNoteResult = { ok: true } | { ok: false; message: string };

// DELETE /core-service/note/{noteId} deletes the note for good and answers 204 No Content.
export async function deleteNote(noteId: number): Promise<DeleteNoteResult> {
  let response: Response;
  try {
    response = await fetchApi(`${NOTES_URL}/${noteId}`, { method: "DELETE" });
  } catch {
    return { ok: false, message: "Could not delete the note. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This note no longer exists. Please refresh the list." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please refresh the list.");
    return { ok: false, message: `Could not delete the note: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
