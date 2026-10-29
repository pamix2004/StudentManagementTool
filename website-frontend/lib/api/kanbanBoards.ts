import { unstable_rethrow } from "next/navigation";
import { fetchApi, readErrorMessage } from "@/lib/apiClient";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type UpdateKanbanBoardTitleResult =
  | { ok: true; title: string }
  | { ok: false; message: string };

// The backend takes the new title as a path segment: PATCH /core-service/kanban/{id}/title/{title}.
// It answers 204 with no body, so the saved title is the one that was sent.
export async function updateKanbanBoardTitle(kanbanBoardId: number, title: string): Promise<UpdateKanbanBoardTitleResult> {
  let response: Response;
  try {
    response = await fetchApi(
      `${API_URL}/core-service/kanban/${kanbanBoardId}/title/${encodeURIComponent(title)}`,
      { method: "PATCH" },
    );
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not rename the board. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, title };
  }

  if (response.status === 404) {
    return { ok: false, message: "This board no longer exists. Please reload the page." };
  }

  if (response.status === 409) {
    return { ok: false, message: "You already have a board with this title." };
  }

  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readErrorMessage(response, "Please check the entered title.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
