import { Suspense } from "react";
import KanbanBoardsList from "@/components/features/KanbanBoardsList";
import { getKanbanBoards } from "@/lib/api/kanbanBoards";

async function KanbanBoards() {
  const result = await getKanbanBoards();

  if (!result.ok) {
    return <p className="text-red-700">{result.message}</p>;
  }

  return <KanbanBoardsList boards={result.boards} />;
}

export default function KanbanModulePage() {
  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">Kanban boards</h1>
      <Suspense fallback={<p className="text-stone-600">Loading...</p>}>
        <KanbanBoards />
      </Suspense>
    </div>
  );
}
