"use server";

import { revalidatePath } from "next/cache";
import {
  createKanbanBoard,
  deleteKanbanBoard,
  type CreateKanbanBoardResult,
  type DeleteKanbanBoardResult,
} from "@/lib/api/kanbanBoards";

// Same limit as the title column in the backend.
const MAX_BOARD_TITLE_LENGTH = 255;

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
// The checks repeat the ones in the modal, because a server action can also be called directly.
export async function createKanbanBoardAction(title: string): Promise<CreateKanbanBoardResult> {
  const trimmedTitle = title.trim();
  if (trimmedTitle === "") {
    return { ok: false, message: "The board needs a title." };
  }
  if (trimmedTitle.length > MAX_BOARD_TITLE_LENGTH) {
    return { ok: false, message: `The title can be at most ${MAX_BOARD_TITLE_LENGTH} characters long.` };
  }

  const result = await createKanbanBoard(trimmedTitle);
  if (result.ok) {
    // The board list renders the boards it gets from the server, so it has to be re-rendered with the new board.
    revalidatePath("/kanban-module");
  }
  return result;
}

export async function deleteKanbanBoardAction(kanbanBoardId: number): Promise<DeleteKanbanBoardResult> {
  const result = await deleteKanbanBoard(kanbanBoardId);
  if (result.ok) {
    revalidatePath("/kanban-module");
  }
  return result;
}
