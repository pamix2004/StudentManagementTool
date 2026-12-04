import { unstable_rethrow } from "next/navigation";
import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import type { ArchivedKanbanCard, KanbanCard, KanbanCardPriority } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type NewKanbanCard = {
  kanbanColumnId: number;
  title: string;
  description: string | null;
  // Same format as KanbanCard.deadline, e.g. "2026-11-05T18:00:00".
  deadline: string | null;
  priority: KanbanCardPriority | null;
  position: string;
};

export type GetKanbanCardsResult =
  | { ok: true; cards: KanbanCard[] }
  | { ok: false; message: string };

// All not archived cards of a board, in no particular order.
export async function getKanbanCards(kanbanBoardId: number): Promise<GetKanbanCardsResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanCard/board/${kanbanBoardId}`);
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not load the cards. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, cards: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This board was not found." };
  }

  return { ok: false, message: `Could not load the cards (status ${response.status}).` };
}

export type GetArchivedKanbanCardsResult =
  | { ok: true; cards: ArchivedKanbanCard[] }
  | { ok: false; message: string };

// The archive of a board: GET /core-service/kanbanCard/board/{id}/archived, the most recently archived cards first.
export async function getArchivedKanbanCards(kanbanBoardId: number): Promise<GetArchivedKanbanCardsResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanCard/board/${kanbanBoardId}/archived`);
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not load the archive. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, cards: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This board was not found." };
  }

  return { ok: false, message: `Could not load the archive (status ${response.status}).` };
}

export type ArchiveKanbanCardResult =
  | { ok: true; card: ArchivedKanbanCard }
  | { ok: false; message: string };

// POST /core-service/kanbanCard/{cardId}/archive. The backend unlinks the card from its column
// and answers with the archived card.
export async function archiveKanbanCard(cardId: number): Promise<ArchiveKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanCard/${cardId}/archive`, { method: "POST" });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not archive the card. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card no longer exists. Please reload the page." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please reload the page.");
    return { ok: false, message: `Could not archive the card: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type RestoreKanbanCardResult =
  | { ok: true; card: KanbanCard }
  | { ok: false; message: string };

// POST /core-service/kanbanCard/{cardId}/restore with { kanbanColumnId, position }, the same body as /move.
// Puts an archived card back into a column of its board and answers with the card as it is on the board now.
export async function restoreKanbanCard(
  cardId: number,
  kanbanColumnId: number,
  position: string,
): Promise<RestoreKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanCard/${cardId}/restore`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kanbanColumnId: kanbanColumnId, position: position }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not restore the card. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card or column no longer exists. Please reload the page." };
  }

  if (response.status === 409) {
    return { ok: false, message: "The order of the cards is out of date. Please reload the page and try again." };
  }

  // 400 also covers a card that is not archived any more, e.g. restored on another device.
  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please reload the page.");
    return { ok: false, message: `Could not restore the card: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type CreateKanbanCardResult =
  | { ok: true; card: KanbanCard }
  | { ok: false; message: string };

export async function createKanbanCard(card: NewKanbanCard): Promise<CreateKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanCard`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(card),
    });
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the card. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This column no longer exists. Please reload the page." };
  }

  if (response.status === 409) {
    return { ok: false, message: "Another card already has this position. Please reload the page and try again." };
  }

  // 400 covers an empty or too long title, a too long description and a wrong date or priority.
  if (response.status >= 400 && response.status < 500) {
    return { ok: false, message: await readErrorMessage(response, "Please check the entered card.") };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type MoveKanbanCardResult =
  | { ok: true; card: KanbanCard }
  | { ok: false; message: string };

// Saves the new column and position of a single dragged card.
export async function moveKanbanCard(
  cardId: number,
  kanbanColumnId: number,
  position: string,
): Promise<MoveKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanCard/${cardId}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kanbanColumnId, position }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the new order. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card or column no longer exists. Please reload the page." };
  }

  if (response.status === 409) {
    return { ok: false, message: "The order of the cards is out of date. Please reload the page and try again." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The new position was rejected.");
    return { ok: false, message: `Could not save the new order: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type UpdateKanbanCardResult =
  | { ok: true; card: KanbanCard }
  | { ok: false; message: string };

export async function updateKanbanCardTitle(cardId: number, title: string): Promise<UpdateKanbanCardResult> {
  return patchKanbanCardText(cardId, "title", title);
}

// null removes the description.
export async function updateKanbanCardDescription(
  cardId: number,
  description: string | null,
): Promise<UpdateKanbanCardResult> {
  return patchKanbanCardText(cardId, "description", description);
}

// Title and description are saved by separate endpoints that work the same way:
// PATCH /core-service/kanbanCard/{cardId}/title with { "title": "..." }, and the same for description.
async function patchKanbanCardText(
  cardId: number,
  field: "title" | "description",
  value: string | null,
): Promise<UpdateKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanCard/${cardId}/${field}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the card. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card no longer exists. Please reload the page." };
  }

  // 400 covers an empty or too long title and a too long description.
  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The change was rejected.");
    return { ok: false, message: `Could not save the card: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

// PATCH /core-service/kanbanCard/{cardId}/priority with { "priority": "high" }. null removes the priority.
// Answers with the whole updated card.
export async function updateKanbanCardPriority(
  cardId: number,
  priority: KanbanCardPriority | null,
): Promise<UpdateKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanCard/${cardId}/priority`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priority: priority }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the priority. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card no longer exists. Please reload the page." };
  }

  // 400 means the backend did not accept the priority value.
  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The priority was rejected.");
    return { ok: false, message: `Could not save the priority: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

// PATCH /core-service/kanbanCard/{cardId}/deadline with { "deadline": "2026-11-05T18:00:00" }. null removes the deadline.
// Answers with the whole updated card.
export async function updateKanbanCardDeadline(
  cardId: number,
  deadline: string | null,
): Promise<UpdateKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanCard/${cardId}/deadline`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deadline: deadline }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the deadline. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card no longer exists. Please reload the page." };
  }

  // 400 means the backend could not read the date.
  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The deadline was rejected.");
    return { ok: false, message: `Could not save the deadline: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type DeleteKanbanCardResult = { ok: true } | { ok: false; message: string };

// Deletes a card for good. DELETE /core-service/kanbanCard/{cardId}, the backend answers 204 No Content.
export async function deleteKanbanCard(cardId: number): Promise<DeleteKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanCard/${cardId}`, { method: "DELETE" });
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not delete the card. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card no longer exists. Please reload the page." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please reload the page.");
    return { ok: false, message: `Could not delete the card: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

// Attaches one of the user's tags to a card and returns the card with its new list of tags.
// PUT /core-service/kanbanCard/{cardId}/tags/{tagId}. Adding a tag that is already attached is not an error.
export async function addTagToKanbanCard(cardId: number, tagId: number): Promise<UpdateKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanCard/${cardId}/tags/${tagId}`, { method: "PUT" });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not add the tag. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  // 404 means either the card or the tag does not exist any more, the backend message says which one.
  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please reload the page.");
    return { ok: false, message: `Could not add the tag: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

// Removes a tag from a card (the tag itself is kept) and returns the card with its new list of tags.
// DELETE /core-service/kanbanCard/{cardId}/tags/{tagId}. Removing a tag that is not attached is not an error.
export async function removeTagFromKanbanCard(cardId: number, tagId: number): Promise<UpdateKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/kanbanCard/${cardId}/tags/${tagId}`, { method: "DELETE" });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not remove the tag. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card no longer exists. Please reload the page." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please reload the page.");
    return { ok: false, message: `Could not remove the tag: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
