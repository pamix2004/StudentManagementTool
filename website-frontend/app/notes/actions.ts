"use server";

import {
  addTagToNote,
  createNote,
  deleteNote,
  removeTagFromNote,
  updateNoteBody,
  updateNotePosition,
  updateNoteTitle,
  type CreateNoteResult,
  type DeleteNoteResult,
  type UpdateNoteResult,
  type UpdateNotePositionResult,
} from "@/lib/api/notes";
import { getTags, type GetTagsResult } from "@/lib/api/tags";

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
export async function createNoteAction(title: string, body: string, position: string): Promise<CreateNoteResult> {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    return { ok: false, message: "The note needs a title." };
  }

  const trimmedBody = body.trim();
  if (!trimmedBody) {
    return { ok: false, message: "The note cannot be empty." };
  }

  return createNote(trimmedTitle, trimmedBody, position);
}

export async function updateNotePositionAction(noteId: number, position: string): Promise<UpdateNotePositionResult> {
  return updateNotePosition(noteId, position);
}

export async function updateNoteTitleAction(noteId: number, title: string): Promise<UpdateNoteResult> {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    return { ok: false, message: "The note needs a title." };
  }

  return updateNoteTitle(noteId, trimmedTitle);
}

export async function updateNoteBodyAction(noteId: number, body: string): Promise<UpdateNoteResult> {
  const trimmedBody = body.trim();
  if (!trimmedBody) {
    return { ok: false, message: "The note cannot be empty." };
  }

  return updateNoteBody(noteId, trimmedBody);
}

// The user's tags, offered in the note details dialog so they can be added to a note.
export async function getTagsAction(): Promise<GetTagsResult> {
  return getTags();
}

export async function addTagToNoteAction(noteId: number, tagId: number): Promise<UpdateNoteResult> {
  return addTagToNote(noteId, tagId);
}

export async function removeTagFromNoteAction(noteId: number, tagId: number): Promise<UpdateNoteResult> {
  return removeTagFromNote(noteId, tagId);
}

export async function deleteNoteAction(noteId: number): Promise<DeleteNoteResult> {
  return deleteNote(noteId);
}
