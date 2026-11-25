import { unstable_rethrow } from "next/navigation";
import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import type { KanbanBoard } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type GetKanbanBoardsResult =
  | { ok: true; boards: KanbanBoard[] }
  | { ok: false; message: string };

// GET /core-service/kanban returns all boards of the logged in user.
export async function getKanbanBoards(): Promise<GetKanbanBoardsResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanban`);
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not load kanban boards. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, boards: await response.json() };
  }

  return { ok: false, message: `Could not load kanban boards (status ${response.status}).` };
}

export type CreateKanbanBoardResult =
  | { ok: true; board: KanbanBoard }
  | { ok: false; message: string };

// POST /core-service/kanban with { "title": "..." } answers 201 with the created board.
export async function createKanbanBoard(title: string): Promise<CreateKanbanBoardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanban`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not create the board. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, board: await response.json() };
  }

  if (response.status === 409) {
    return { ok: false, message: "You already have a board with this title." };
  }

  // 400 means an empty or too long title.
  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readErrorMessage(response, "Please check the entered title.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type DeleteKanbanBoardResult = { ok: true } | { ok: false; message: string };

// DELETE /core-service/kanban/{id} deletes the board with all of its columns and cards, it answers 204 No Content.
export async function deleteKanbanBoard(kanbanBoardId: number): Promise<DeleteKanbanBoardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanban/${kanbanBoardId}`, { method: "DELETE" });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not delete the board. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 404) {
    return { ok: false, message: "This board no longer exists. Please reload the page." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please reload the page.");
    return { ok: false, message: `Could not delete the board: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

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
