import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";
import type { ArchivedKanbanCard, KanbanCard, KanbanCardPriority } from "@/lib/types";

const CARDS_URL = `${API_URL}/core-service/kanbanCard`;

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

// GET /core-service/kanbanCard/board/{id} returns all not archived cards of a board, in no particular order.
export async function getKanbanCards(kanbanBoardId: number): Promise<GetKanbanCardsResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CARDS_URL}/board/${kanbanBoardId}`);
  } catch {
    return { ok: false, message: "Could not load the cards. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, cards: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This board was not found." };
  }

  return { ok: false, message: `Could not load the cards (status ${response.status}).` };
}

export type GetArchivedKanbanCardsResult =
  | { ok: true; cards: ArchivedKanbanCard[] }
  | { ok: false; message: string };

// GET /core-service/kanbanCard/board/{id}/archived returns the archive of a board, the most recently archived cards first.
export async function getArchivedKanbanCards(kanbanBoardId: number): Promise<GetArchivedKanbanCardsResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CARDS_URL}/board/${kanbanBoardId}/archived`);
  } catch {
    return { ok: false, message: "Could not load the archive. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, cards: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: "Your session has expired. Please log in again." };
  }

  if (response.status === 404) {
    return { ok: false, message: "This board was not found." };
  }

  return { ok: false, message: `Could not load the archive (status ${response.status}).` };
}

export type ArchiveKanbanCardResult =
  | { ok: true; card: ArchivedKanbanCard }
  | { ok: false; message: string };

// POST /core-service/kanbanCard/{cardId}/archive unlinks the card from its column and answers with the archived card.
export async function archiveKanbanCard(cardId: number): Promise<ArchiveKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CARDS_URL}/${cardId}/archive`, { method: "POST" });
  } catch {
    return { ok: false, message: "Could not archive the card. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card no longer exists. Please refresh the board." };
  }

  return { ok: false, message: await readSaveError(response, "The card could not be archived.") };
}

export type SaveKanbanCardResult =
  | { ok: true; card: KanbanCard }
  | { ok: false; message: string };

// POST /core-service/kanbanCard answers with the created card.
export async function createKanbanCard(card: NewKanbanCard): Promise<SaveKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(CARDS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(card),
    });
  } catch {
    return { ok: false, message: "Could not save the card. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This column no longer exists. Please refresh the board." };
  }

  if (response.status === 409) {
    return { ok: false, message: "Another card already has this position. Please refresh the board and try again." };
  }

  // 400 covers an empty or too long title, a too long description and a wrong date or priority.
  return { ok: false, message: await readSaveError(response, "Please check the entered card.") };
}

// POST /core-service/kanbanCard/{cardId}/move with { kanbanColumnId, position } answers with the moved card.
// Used both for reordering cards inside a column (same kanbanColumnId) and for moving a card to another column.
export async function moveKanbanCard(cardId: number, kanbanColumnId: number, position: string): Promise<SaveKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CARDS_URL}/${cardId}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kanbanColumnId, position }),
    });
  } catch {
    return { ok: false, message: "Could not save the new order of cards. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card no longer exists. Please refresh the board." };
  }

  if (response.status === 409) {
    return { ok: false, message: "The order of the cards is out of date. Please refresh the board and try again." };
  }

  return { ok: false, message: await readSaveError(response, "The new position was rejected.") };
}

// POST /core-service/kanbanCard/{cardId}/restore with { kanbanColumnId, position }, the same body as /move.
// Puts an archived card back into a column of its board and answers with the card as it is on the board now.
export async function restoreKanbanCard(cardId: number, kanbanColumnId: number, position: string): Promise<SaveKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CARDS_URL}/${cardId}/restore`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kanbanColumnId: kanbanColumnId, position: position }),
    });
  } catch {
    return { ok: false, message: "Could not restore the card. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card or column no longer exists. Please refresh the board." };
  }

  if (response.status === 409) {
    return { ok: false, message: "The order of the cards is out of date. Please refresh the board and try again." };
  }

  // 400 also covers a card that is not archived any more, e.g. restored on the website.
  return { ok: false, message: await readSaveError(response, "The card could not be restored.") };
}

export async function updateKanbanCardTitle(cardId: number, title: string): Promise<SaveKanbanCardResult> {
  return patchKanbanCardText(cardId, "title", title);
}

// null removes the description.
export async function updateKanbanCardDescription(cardId: number, description: string | null): Promise<SaveKanbanCardResult> {
  return patchKanbanCardText(cardId, "description", description);
}

// Title and description are saved by separate endpoints that work the same way:
// PATCH /core-service/kanbanCard/{cardId}/title with { "title": "..." }, and the same for description.
// Both answer with the whole updated card.
async function patchKanbanCardText(
  cardId: number,
  field: "title" | "description",
  value: string | null,
): Promise<SaveKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CARDS_URL}/${cardId}/${field}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
  } catch {
    return { ok: false, message: "Could not save the card. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card no longer exists. Please refresh the board." };
  }

  // 400 covers an empty or too long title and a too long description.
  return { ok: false, message: await readSaveError(response, "The change was rejected.") };
}

// PATCH /core-service/kanbanCard/{cardId}/priority with { "priority": "high" }. null removes the priority.
// Answers with the whole updated card.
export async function updateKanbanCardPriority(
  cardId: number,
  priority: KanbanCardPriority | null,
): Promise<SaveKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CARDS_URL}/${cardId}/priority`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ priority }),
    });
  } catch {
    return { ok: false, message: "Could not save the priority. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card no longer exists. Please refresh the board." };
  }

  // 400 means the backend did not accept the priority value.
  return { ok: false, message: await readSaveError(response, "The priority was rejected.") };
}

// PATCH /core-service/kanbanCard/{cardId}/deadline with { "deadline": "2026-11-05T18:00:00" }. null removes the deadline.
// Answers with the whole updated card.
export async function updateKanbanCardDeadline(cardId: number, deadline: string | null): Promise<SaveKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CARDS_URL}/${cardId}/deadline`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deadline: deadline }),
    });
  } catch {
    return { ok: false, message: "Could not save the deadline. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card no longer exists. Please refresh the board." };
  }

  // 400 means the backend could not read the date.
  return { ok: false, message: await readSaveError(response, "The deadline was rejected.") };
}

// Attaches one of the user's tags to a card and answers with the card and its new list of tags.
// PUT /core-service/kanbanCard/{cardId}/tags/{tagId}. Adding a tag that is already attached is not an error.
export async function addTagToKanbanCard(cardId: number, tagId: number): Promise<SaveKanbanCardResult> {
  return changeKanbanCardTag(cardId, tagId, "PUT");
}

// Removes a tag from a card (the tag itself is kept) and answers with the card and its new list of tags.
// DELETE /core-service/kanbanCard/{cardId}/tags/{tagId}. Removing a tag that is not attached is not an error.
export async function removeTagFromKanbanCard(cardId: number, tagId: number): Promise<SaveKanbanCardResult> {
  return changeKanbanCardTag(cardId, tagId, "DELETE");
}

export type DeleteKanbanCardResult = { ok: true } | { ok: false; message: string };

// DELETE /core-service/kanbanCard/{cardId} deletes the card for good and answers 204 No Content.
export async function deleteKanbanCard(cardId: number): Promise<DeleteKanbanCardResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CARDS_URL}/${cardId}`, { method: "DELETE" });
  } catch {
    return { ok: false, message: "Could not delete the card. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 404) {
    return { ok: false, message: "This card no longer exists. Please refresh the board." };
  }

  return { ok: false, message: await readSaveError(response, "The card could not be deleted.") };
}

async function changeKanbanCardTag(cardId: number, tagId: number, method: "PUT" | "DELETE"): Promise<SaveKanbanCardResult> {
  const action = method === "PUT" ? "add" : "remove";
  let response: Response;
  try {
    response = await fetchApi(`${CARDS_URL}/${cardId}/tags/${tagId}`, { method });
  } catch {
    return { ok: false, message: `Could not ${action} the tag. Is the server running?` };
  }

  if (response.ok) {
    return { ok: true, card: await response.json() };
  }

  // 404 means either the card or the tag does not exist any more, the backend message says which one.
  const reason = await readSaveError(response, "Please refresh the board.");
  return { ok: false, message: `Could not ${action} the tag: ${reason}` };
}

async function readSaveError(response: Response, fallback: string): Promise<string> {
  if (response.status === 401) {
    return "Your session has expired. Please log in again.";
  }

  // Other 4xx answers mean the request was rejected, the backend message says why.
  if (response.status >= 400 && response.status < 500) {
    return readErrorMessage(response, fallback);
  }

  return "Something went wrong on the server. Please try again later.";
}
