"use server";

import {
  createKanbanColumn,
  updateKanbanColumnPosition,
  type CreateKanbanColumnResult,
  type UpdateKanbanColumnPositionResult,
} from "@/lib/api/kanbanColumns";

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
