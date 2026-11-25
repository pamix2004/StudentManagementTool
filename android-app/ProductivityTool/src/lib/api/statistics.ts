import { fetchApi } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";
import type { Statistics } from "@/lib/types";

export type GetStatisticsResult =
  | { ok: true; statistics: Statistics }
  | { ok: false; message: string };

// GET /core-service/statistics returns all statistics of the logged in user (flashcards, kanban, calendar, notes, tags).
export async function getStatistics(): Promise<GetStatisticsResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/statistics`);
  } catch {
    return { ok: false, message: "Could not load statistics. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, statistics: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  return { ok: false, message: `Could not load statistics (status ${response.status}).` };
}
