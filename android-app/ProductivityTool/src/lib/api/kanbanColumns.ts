import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";
import type { KanbanColumn } from "@/lib/types";

const COLUMNS_URL = `${API_URL}/core-service/kanbanColumn`;

export type SaveKanbanColumnResult =
  | { ok: true; column: KanbanColumn }
  | { ok: false; message: string };

// POST /core-service/kanbanColumn with { kanbanBoardId, title, wipLimit, position } answers with the created column.
export async function createKanbanColumn(
  kanbanBoardId: number,
  title: string,
  wipLimit: number | null,
  position: string,
): Promise<SaveKanbanColumnResult> {
  let response: Response;
  try {
    response = await fetchApi(COLUMNS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kanbanBoardId, title, wipLimit, position }),
    });
  } catch {
    return { ok: false, message: "Could not save the column. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, column: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This board no longer exists. Please go back to the list of boards." };
  }

  if (response.status === 409) {
    return { ok: false, message: "Another column already has this position. Please refresh the board and try again." };
  }

  // 400 covers the column limit, an empty title and a wrong WIP limit, the backend message says which one.
  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readErrorMessage(response, "Please check the entered column.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

// PATCH /core-service/kanbanColumn/{columnId}/title with { "title": "..." } answers with the updated column.
export async function updateKanbanColumnTitle(columnId: number, title: string): Promise<SaveKanbanColumnResult> {
  let response: Response;
  try {
    response = await fetchApi(`${COLUMNS_URL}/${columnId}/title`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
  } catch {
    return { ok: false, message: "Could not rename the column. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, column: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This column no longer exists. Please refresh the board." };
  }

  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readErrorMessage(response, "Please check the entered title.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

// PATCH /core-service/kanbanColumn/{columnId}/wipLimit with { "wipLimit": 5 } answers with the updated column.
// null removes the limit.
export async function updateKanbanColumnWipLimit(columnId: number, wipLimit: number | null): Promise<SaveKanbanColumnResult> {
  let response: Response;
  try {
    response = await fetchApi(`${COLUMNS_URL}/${columnId}/wipLimit`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wipLimit: wipLimit }),
    });
  } catch {
    return { ok: false, message: "Could not save the WIP limit. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, column: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This column no longer exists. Please refresh the board." };
  }

  // 400 means the limit is not between 1 and 25.
  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readErrorMessage(response, "Please check the entered WIP limit.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

// PATCH /core-service/kanbanColumn/{columnId}/position with { "position": "..." } answers with the moved column.
export async function updateKanbanColumnPosition(columnId: number, position: string): Promise<SaveKanbanColumnResult> {
  let response: Response;
  try {
    response = await fetchApi(`${COLUMNS_URL}/${columnId}/position`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ position }),
    });
  } catch {
    return { ok: false, message: "Could not save the new order of columns. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, column: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This column no longer exists. Please refresh the board." };
  }

  if (response.status === 409) {
    return { ok: false, message: "The order of the columns is out of date. Please refresh the board and try again." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The new position was rejected.");
    return { ok: false, message: `Could not save the new order of columns: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type DeleteKanbanColumnResult = { ok: true } | { ok: false; message: string };

// DELETE /core-service/kanbanColumn/{columnId} deletes the column together with all of its cards
// and answers 204 No Content.
export async function deleteKanbanColumn(columnId: number): Promise<DeleteKanbanColumnResult> {
  let response: Response;
  try {
    response = await fetchApi(`${COLUMNS_URL}/${columnId}`, { method: "DELETE" });
  } catch {
    return { ok: false, message: "Could not delete the column. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This column no longer exists. Please refresh the board." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please refresh the board.");
    return { ok: false, message: `Could not delete the column: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
