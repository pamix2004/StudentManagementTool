import { unstable_rethrow } from "next/navigation";
import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import type { KanbanCard, KanbanCardPriority } from "@/lib/types";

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
