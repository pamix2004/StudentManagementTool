"use server";

import {
  createKanbanColumn,
  updateKanbanColumnPosition,
  updateKanbanColumnTitle,
  type CreateKanbanColumnResult,
  type UpdateKanbanColumnPositionResult,
  type UpdateKanbanColumnTitleResult,
} from "@/lib/api/kanbanColumns";
import { updateKanbanBoardTitle, type UpdateKanbanBoardTitleResult } from "@/lib/api/kanbanBoards";
import {
  addTagToKanbanCard,
  createKanbanCard,
  moveKanbanCard,
  removeTagFromKanbanCard,
  updateKanbanCardDescription,
  updateKanbanCardPriority,
  updateKanbanCardTitle,
  type CreateKanbanCardResult,
  type MoveKanbanCardResult,
  type NewKanbanCard,
  type UpdateKanbanCardResult,
} from "@/lib/api/kanbanCards";
import { getTags, type GetTagsResult } from "@/lib/api/tags";
import type { KanbanCardPriority } from "@/lib/types";

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
export async function createKanbanColumnAction(
  kanbanBoardId: number,
  title: string,
  wipLimit: number | null,
  position: string,
): Promise<CreateKanbanColumnResult> {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    return { ok: false, message: "The column needs a title." };
  }

  return createKanbanColumn(kanbanBoardId, trimmedTitle, wipLimit, position);
}

export async function updateKanbanColumnPositionAction(
  columnId: number,
  position: string,
): Promise<UpdateKanbanColumnPositionResult> {
  return updateKanbanColumnPosition(columnId, position);
}

export async function updateKanbanColumnTitleAction(
  columnId: number,
  title: string,
): Promise<UpdateKanbanColumnTitleResult> {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    return { ok: false, message: "The column needs a title." };
  }

  return updateKanbanColumnTitle(columnId, trimmedTitle);
}

export async function updateKanbanBoardTitleAction(
  kanbanBoardId: number,
  title: string,
): Promise<UpdateKanbanBoardTitleResult> {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    return { ok: false, message: "The board needs a title." };
  }

  return updateKanbanBoardTitle(kanbanBoardId, trimmedTitle);
}

export async function createKanbanCardAction(card: NewKanbanCard): Promise<CreateKanbanCardResult> {
  const trimmedTitle = card.title.trim();
  if (!trimmedTitle) {
    return { ok: false, message: "The card needs a title." };
  }

  // An empty description is sent as null, the same as "no description".
  const trimmedDescription = card.description?.trim() || null;

  return createKanbanCard({ ...card, title: trimmedTitle, description: trimmedDescription });
}

export async function moveKanbanCardAction(
  cardId: number,
  kanbanColumnId: number,
  position: string,
): Promise<MoveKanbanCardResult> {
  return moveKanbanCard(cardId, kanbanColumnId, position);
}

export async function updateKanbanCardTitleAction(cardId: number, title: string): Promise<UpdateKanbanCardResult> {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    return { ok: false, message: "The card needs a title." };
  }

  return updateKanbanCardTitle(cardId, trimmedTitle);
}

export async function updateKanbanCardDescriptionAction(
  cardId: number,
  description: string,
): Promise<UpdateKanbanCardResult> {
  // An empty description is sent as null, the same as "no description".
  return updateKanbanCardDescription(cardId, description.trim() || null);
}

// null removes the priority from the card.
export async function updateKanbanCardPriorityAction(
  cardId: number,
  priority: KanbanCardPriority | null,
): Promise<UpdateKanbanCardResult> {
  return updateKanbanCardPriority(cardId, priority);
}

// The user's tags, offered in the card details dialog so they can be added to a card.
export async function getTagsAction(): Promise<GetTagsResult> {
  return getTags();
}

export async function addTagToKanbanCardAction(cardId: number, tagId: number): Promise<UpdateKanbanCardResult> {
  return addTagToKanbanCard(cardId, tagId);
}

export async function removeTagFromKanbanCardAction(cardId: number, tagId: number): Promise<UpdateKanbanCardResult> {
  return removeTagFromKanbanCard(cardId, tagId);
}
