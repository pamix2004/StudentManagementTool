"use server";

import { deleteTag, updateTagName, type DeleteTagResult, type UpdateTagResult } from "@/lib/api/tags";

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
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
