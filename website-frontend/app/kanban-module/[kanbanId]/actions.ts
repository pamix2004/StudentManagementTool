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
