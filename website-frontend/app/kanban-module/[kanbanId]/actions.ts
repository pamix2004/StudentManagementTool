"use server";

import { revalidatePath } from "next/cache";
import {
  createKanbanColumn,
  deleteKanbanColumn,
  updateKanbanColumnPosition,
  updateKanbanColumnTitle,
  type CreateKanbanColumnResult,
  type DeleteKanbanColumnResult,
  type UpdateKanbanColumnPositionResult,
  type UpdateKanbanColumnTitleResult,
} from "@/lib/api/kanbanColumns";
import { updateKanbanBoardTitle, type UpdateKanbanBoardTitleResult } from "@/lib/api/kanbanBoards";
import {
  addTagToKanbanCard,
  createKanbanCard,
  deleteKanbanCard,
  moveKanbanCard,
  removeTagFromKanbanCard,
  updateKanbanCardDeadline,
  updateKanbanCardDescription,
  updateKanbanCardPriority,
  updateKanbanCardTitle,
  type CreateKanbanCardResult,
  type DeleteKanbanCardResult,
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

export async function deleteKanbanColumnAction(columnId: number): Promise<DeleteKanbanColumnResult> {
  return deleteKanbanColumn(columnId);
}

export async function updateKanbanBoardTitleAction(
  kanbanBoardId: number,
  title: string,
): Promise<UpdateKanbanBoardTitleResult> {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    return { ok: false, message: "The board needs a title." };
  }

  const result = await updateKanbanBoardTitle(kanbanBoardId, trimmedTitle);
  if (result.ok) {
    // The list of boards renders the titles it gets from the server, so it shows the new title after going back.
    revalidatePath("/kanban-module");
  }
  return result;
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

// deadline is e.g. "2026-11-05T18:00:00", null removes the deadline from the card.
export async function updateKanbanCardDeadlineAction(
  cardId: number,
  deadline: string | null,
): Promise<UpdateKanbanCardResult> {
  return updateKanbanCardDeadline(cardId, deadline);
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

export async function deleteKanbanCardAction(cardId: number): Promise<DeleteKanbanCardResult> {
  return deleteKanbanCard(cardId);
}
