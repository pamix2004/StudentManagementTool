import { unstable_rethrow } from "next/navigation";
import { fetchApi } from "@/lib/apiClient";
import type { Tag } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type GetTagsResult =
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
