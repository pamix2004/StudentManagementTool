import { unstable_rethrow } from "next/navigation";
import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import type { Tag } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type  GetTagsResult =
  | { ok: true; tags: Tag[] }
  | { ok: false; message: string };

// Returns all tags of the logged-in user.
// GET /core-service/tag
export async function getTags(): Promise<GetTagsResult> {
  let response: Response;
  try {
    // fetchApi already redirects on 401 and shows the forbidden page on 403.
    response = await fetchApi(`${API_URL}/core-service/tag`);
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not load tags. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, tags: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "User not found." };
  }

  return { ok: false, message: "Could not load tags. Please try again later." };
}

export type CreateTagResult =
  | { ok: true; tag: Tag }
  | { ok: false; message: string };

// Creates a new tag for the logged-in user.
// POST /core-service/tag with { "name": "..." }, returns 201 with the created TagDto.
export async function createTag(name: string): Promise<CreateTagResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/tag`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not add the tag. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, tag: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "User not found." };
  }

  if (response.status === 409) {
    return { ok: false, message: "You already have a tag with this name." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The tag was rejected.");
    return { ok: false, message: `Could not add the tag: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type UpdateTagResult =
  | { ok: true; tag: Tag }
  | { ok: false; message: string };

// Renames a tag.
// PATCH /core-service/tag/{tagId} with { "name": "..." }, returns the updated TagDto.
export async function updateTagName(tagId: number, name: string): Promise<UpdateTagResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/tag/${tagId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not rename the tag. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, tag: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This tag no longer exists. Please reload the page." };
  }

  if (response.status === 409) {
    return { ok: false, message: "You already have a tag with this name." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The new name was rejected.");
    return { ok: false, message: `Could not rename the tag: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type DeleteTagResult =
  | { ok: true }
  | { ok: false; message: string };

// Deletes a tag. The backend also removes it from every calendar event that uses it.
// DELETE /core-service/tag/{tagId}, returns 204 No Content.
export async function deleteTag(tagId: number): Promise<DeleteTagResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/tag/${tagId}`, {
      method: "DELETE",
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not delete the tag. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 404) {
    return { ok: false, message: "This tag no longer exists. Please reload the page." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The tag could not be deleted.");
    return { ok: false, message: `Could not delete the tag: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
