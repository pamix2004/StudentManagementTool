import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";
import type { KanbanBoard, KanbanColumn } from "@/lib/types";

const KANBAN_URL = `${API_URL}/core-service/kanban`;

export type GetKanbanBoardsResult =
  | { ok: true; boards: KanbanBoard[] }
  | { ok: false; message: string };

// GET /core-service/kanban returns all boards of the logged in user.
export async function getKanbanBoards(): Promise<GetKanbanBoardsResult> {
  let response: Response;
  try {
    response = await fetchApi(KANBAN_URL);
  } catch {
    return { ok: false, message: "Could not load kanban boards. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, boards: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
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
    response = await fetchApi(KANBAN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title }),
    });
  } catch {
    return { ok: false, message: "Could not create the board. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, board: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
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
    response = await fetchApi(`${KANBAN_URL}/${kanbanBoardId}`, { method: "DELETE" });
  } catch {
    return { ok: false, message: "Could not delete the board. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This board no longer exists. Please refresh the list." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please refresh the list.");
    return { ok: false, message: `Could not delete the board: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type GetKanbanBoardDataResult =
  | { ok: true; board: KanbanBoard; columns: KanbanColumn[] }
  | { ok: false; message: string };

// GET /core-service/kanban/getData/{id} returns the board together with its columns (in no particular order).
// The answer looks like { "kanbanDto": { "id": 1, "title": "..." }, "listOfColumns": [...] }.
export async function getKanbanBoardData(kanbanBoardId: number): Promise<GetKanbanBoardDataResult> {
  let response: Response;
  try {
    response = await fetchApi(`${KANBAN_URL}/getData/${kanbanBoardId}`);
  } catch {
    return { ok: false, message: "Could not load the board. Is the server running?" };
  }

  if (response.ok) {
    const data = await response.json();
    return { ok: true, board: data.kanbanDto, columns: data.listOfColumns };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This board was not found." };
  }

  return { ok: false, message: `Could not load the board (status ${response.status}).` };
}

export type UpdateKanbanBoardTitleResult =
  | { ok: true; title: string }
  | { ok: false; message: string };

// The backend takes the new title as a path segment: PATCH /core-service/kanban/{id}/title/{title}.
// It answers 204 with no body, so the saved title is the one that was sent.
export async function updateKanbanBoardTitle(kanbanBoardId: number, title: string): Promise<UpdateKanbanBoardTitleResult> {
  let response: Response;
  try {
    response = await fetchApi(`${KANBAN_URL}/${kanbanBoardId}/title/${encodeURIComponent(title)}`, {
      method: "PATCH",
    });
  } catch {
    return { ok: false, message: "Could not rename the board. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, title };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This board no longer exists. Please go back to the list of boards." };
  }

  if (response.status === 409) {
    return { ok: false, message: "You already have a board with this title." };
  }

  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readErrorMessage(response, "Please check the entered title.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
