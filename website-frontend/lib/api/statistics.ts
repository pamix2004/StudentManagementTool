import { unstable_rethrow } from "next/navigation";
import { fetchApi } from "@/lib/apiClient";
import type { Statistics } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type GetStatisticsResult =
  | { ok: true; statistics: Statistics }
  | { ok: false; message: string };

// Returns all statistics of the logged-in user (flashcards, kanban, calendar, notes, tags) in one response.
// GET /core-service/statistics
export async function getStatistics(): Promise<GetStatisticsResult> {
  let response: Response;
  try {
    // fetchApi already redirects on 401 and shows the forbidden page on 403.
    response = await fetchApi(`${API_URL}/core-service/statistics`);
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not load statistics. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, statistics: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "User not found." };
  }

  return { ok: false, message: "Could not load statistics. Please try again later." };
}
