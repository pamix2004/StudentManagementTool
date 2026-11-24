import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";
import type { Tag } from "@/lib/types";

const TAGS_URL = `${API_URL}/core-service/tag`;

export type GetTagsResult =
  | { ok: true; tags: Tag[] }
  | { ok: false; message: string };

// GET /core-service/tag returns all tags of the logged in user.
export async function getTags(): Promise<GetTagsResult> {
  let response: Response;
  try {
    response = await fetchApi(TAGS_URL);
  } catch {
    return { ok: false, message: "Could not load tags. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, tags: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  return { ok: false, message: `Could not load tags (status ${response.status}).` };
}

export type SaveTagResult =
  | { ok: true; tag: Tag }
  | { ok: false; message: string };

// POST /core-service/tag with { "name": "..." } answers 201 with the created tag.
export async function createTag(name: string): Promise<SaveTagResult> {
  let response: Response;
  try {
    response = await fetchApi(TAGS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
  } catch {
    return { ok: false, message: "Could not add the tag. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, tag: await response.json() };
  }

  return { ok: false, message: await readTagError(response, "add") };
}

// PATCH /core-service/tag/{tagId} with { "name": "..." } answers with the renamed tag.
export async function updateTagName(tagId: number, name: string): Promise<SaveTagResult> {
  let response: Response;
  try {
    response = await fetchApi(`${TAGS_URL}/${tagId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
  } catch {
    return { ok: false, message: "Could not rename the tag. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, tag: await response.json() };
  }

  return { ok: false, message: await readTagError(response, "rename") };
}

export type DeleteTagResult =
  | { ok: true }
  | { ok: false; message: string };

// DELETE /core-service/tag/{tagId} answers 204. The backend also removes the tag from every note, card and event.
export async function deleteTag(tagId: number): Promise<DeleteTagResult> {
  let response: Response;
  try {
    response = await fetchApi(`${TAGS_URL}/${tagId}`, { method: "DELETE" });
  } catch {
    return { ok: false, message: "Could not delete the tag. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  return { ok: false, message: await readTagError(response, "delete") };
}

async function readTagError(response: Response, action: "add" | "rename" | "delete"): Promise<string> {
  if (response.status === 401) {
    return "Your session has expired. Please log in again.";
  }

  if (response.status === 404) {
    return "This tag no longer exists. Please refresh the list.";
  }

  if (response.status === 409) {
    return "You already have a tag with this name.";
  }

  // Other 4xx answers mean the name was rejected, the backend message says why (for example an empty name).
  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The tag was rejected.");
    return `Could not ${action} the tag: ${reason}`;
  }

  return "Something went wrong on the server. Please try again later.";
}
