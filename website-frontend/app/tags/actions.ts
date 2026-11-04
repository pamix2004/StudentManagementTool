"use server";

import {
  createTag,
  deleteTag,
  updateTagName,
  type CreateTagResult,
  type DeleteTagResult,
  type UpdateTagResult,
} from "@/lib/api/tags";

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
export async function createTagAction(name: string): Promise<CreateTagResult> {
  const trimmedName = name.trim();
  if (trimmedName === "") {
    return { ok: false, message: "The tag needs a name." };
  }

  return createTag(trimmedName);
}

export async function updateTagNameAction(tagId: number, name: string): Promise<UpdateTagResult> {
  const trimmedName = name.trim();
  if (trimmedName === "") {
    return { ok: false, message: "The tag needs a name." };
  }

  return updateTagName(tagId, trimmedName);
}

export async function deleteTagAction(tagId: number): Promise<DeleteTagResult> {
  return deleteTag(tagId);
}
