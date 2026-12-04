import { unstable_rethrow } from "next/navigation";
import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import type { KanbanColumn } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type CreateKanbanColumnResult =
  | { ok: true; column: KanbanColumn }
  | { ok: false; message: string };

export async function createKanbanColumn(
  kanbanBoardId: number,
  title: string,
  wipLimit: number | null,
  position: string,
): Promise<CreateKanbanColumnResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanColumn`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kanbanBoardId, title, wipLimit, position }),
    });
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the column. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, column: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This board no longer exists. Please reload the page." };
  }

  if (response.status === 409) {
    return { ok: false, message: "Another column already has this position. Please reload the page and try again." };
  }

  // 400 covers the column limit, an empty title and a wrong WIP limit, the backend message says which one.
  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readErrorMessage(response, "Please check the entered column.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type UpdateKanbanColumnPositionResult =
  | { ok: true; column: KanbanColumn }
  | { ok: false; message: string };

// Saves the new position of a single dragged column.
export async function updateKanbanColumnPosition(
  columnId: number,
  position: string,
): Promise<UpdateKanbanColumnPositionResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanColumn/${columnId}/position`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ position }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the new order. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, column: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This column no longer exists. Please reload the page." };
  }

  if (response.status === 409) {
    return { ok: false, message: "The order of the columns is out of date. Please reload the page and try again." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The new position was rejected.");
    return { ok: false, message: `Could not save the new order: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type UpdateKanbanColumnTitleResult =
  | { ok: true; column: KanbanColumn }
  | { ok: false; message: string };

export async function updateKanbanColumnTitle(
  columnId: number,
  title: string,
): Promise<UpdateKanbanColumnTitleResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanColumn/${columnId}/title`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not rename the column. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, column: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This column no longer exists. Please reload the page." };
  }

  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readErrorMessage(response, "Please check the entered title.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

// PATCH /core-service/kanbanColumn/{columnId}/wipLimit with { "wipLimit": 5 }. null removes the limit.
// Answers with the whole updated column.
export async function updateKanbanColumnWipLimit(
  columnId: number,
  wipLimit: number | null,
): Promise<UpdateKanbanColumnTitleResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanColumn/${columnId}/wipLimit`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wipLimit: wipLimit }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the WIP limit. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, column: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This column no longer exists. Please reload the page." };
  }

  // 400 means the limit is not between 1 and 25.
  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readErrorMessage(response, "Please check the entered WIP limit.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type DeleteKanbanColumnResult = { ok: true } | { ok: false; message: string };

// Deletes a column together with all of its cards.
// DELETE /core-service/kanbanColumn/{columnId}, the backend answers 204 No Content.
export async function deleteKanbanColumn(columnId: number): Promise<DeleteKanbanColumnResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanColumn/${columnId}`, { method: "DELETE" });
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not delete the column. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 404) {
    return { ok: false, message: "This column no longer exists. Please reload the page." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please reload the page.");
    return { ok: false, message: `Could not delete the column: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
