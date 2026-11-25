"use client";

// Client component because it keeps which modal is open ("New board" or "Delete board").

import { useState } from "react";
import Link from "next/link";
import CreateKanbanBoardModal from "@/components/features/CreateKanbanBoardModal";
import DeleteKanbanBoardModal from "@/components/features/DeleteKanbanBoardModal";
import TrashIcon from "@/components/ui/TrashIcon";
import type { KanbanBoard } from "@/lib/types";

// The boards are rendered straight from the prop and never copied into state, like the flashcard decks.
// Next.js keeps this page alive (hidden) when the user opens a board, so a copy in useState would keep
// showing old data. The server actions call revalidatePath("/kanban-module"), which sends a fresh "boards" prop.
export default function KanbanBoardsList({ boards }: { boards: KanbanBoard[] }) {
  const [createModalOpen, setCreateModalOpen] = useState(false);
  // The board shown in the "Delete board" modal, null while the modal is closed.
  const [boardToDelete, setBoardToDelete] = useState<KanbanBoard | null>(null);

  let list;
  if (boards.length === 0) {
    list = <p className="text-stone-500">No boards yet. Create one to start planning your tasks.</p>;
  } else {
    list = (
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {boards.map(function (board) {
          return (
            // The link and the delete button sit next to each other (a button inside a link is not allowed).
            // focus-within highlights the card also when the link is focused with Tab.
            <li
              key={board.id}
              className="flex items-start rounded-md border border-peach bg-sand shadow-sm transition-colors duration-200 hover:border-accent focus-within:border-accent"
            >
              <Link
                href={`/kanban-module/${board.id}`}
                className="min-w-0 flex-1 self-stretch p-4 focus-visible:outline-none"
              >
                <h2 className="wrap-break-word font-medium text-stone-800">{board.title}</h2>
              </Link>
              <button
                type="button"
                onClick={() => setBoardToDelete(board)}
                aria-label={`Delete board ${board.title}`}
                title="Delete board"
                className="m-2 shrink-0 rounded-md p-1.5 text-stone-500 transition-colors duration-200 hover:bg-red-500/10 hover:text-red-700 focus-visible:outline-2 focus-visible:outline-accent"
              >
                <TrashIcon className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  let modal = null;
  if (createModalOpen) {
    // No need to add the board here: createKanbanBoardAction revalidates this page and the new board arrives in "boards".
    modal = <CreateKanbanBoardModal onCreated={() => setCreateModalOpen(false)} onClose={() => setCreateModalOpen(false)} />;
  } else if (boardToDelete !== null) {
    modal = (
      <DeleteKanbanBoardModal
        board={boardToDelete}
        onDeleted={() => setBoardToDelete(null)}
        onClose={() => setBoardToDelete(null)}
      />
    );
  }

  let countLabel: string;
  if (boards.length === 1) {
    countLabel = "1 board";
  } else {
    countLabel = `${boards.length} boards`;
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <p className="text-sm text-stone-600">{countLabel}</p>
        <button
          type="button"
          onClick={() => setCreateModalOpen(true)}
          className="rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover"
        >
          New board
        </button>
      </div>
      {list}
      {modal}
    </div>
  );
}
