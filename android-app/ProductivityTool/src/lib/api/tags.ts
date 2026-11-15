import { fetchApi } from "@/lib/apiClient";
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
