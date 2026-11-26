import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import Link from "next/link";
import { fetchApi } from "@/lib/apiClient";
import { getKanbanCards } from "@/lib/api/kanbanCards";
import { getTags } from "@/lib/api/tags";
import KanbanBoardColumns from "@/components/features/KanbanBoardColumns";
import KanbanBoardTitle from "@/components/features/KanbanBoardTitle";
import type { KanbanColumn, Tag } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

type KanbanBoardData = {
  kanbanDto: { id: number; title: string };
  listOfColumns: KanbanColumn[];
};

async function Board({ kanbanId }: { kanbanId: string }) {
  let data: KanbanBoardData | null = null;
  let error = "";
  try {
    const res = await fetchApi(`${API_URL}/core-service/kanban/getData/${encodeURIComponent(kanbanId)}`);
    if (res.ok) {
      data = await res.json();
    } else if (res.status === 404) {
      error = "This board was not found.";
    } else {
      error = `Could not load the board (status ${res.status}).`;
    }
  } catch (err) {
    unstable_rethrow(err);
    error = "Could not load the board. Is the server running?";
  }

  if (!data) {
    return <p className="text-red-700">{error}</p>;
  }

  // The board is not shown without its cards, an empty-looking board would be misleading.
  const cardsResult = await getKanbanCards(data.kanbanDto.id);
  if (!cardsResult.ok) {
    return <p className="text-red-700">{cardsResult.message}</p>;
  }

  // The tags are only needed for the tag filter. If they cannot be loaded, the board is still shown
  // and the filter says it is unavailable.
  const tagsResult = await getTags();
  let allTags: Tag[] | null = null;
  if (tagsResult.ok) {
    allTags = tagsResult.tags;
  }

  return (
    <>
      <KanbanBoardTitle kanbanBoardId={data.kanbanDto.id} title={data.kanbanDto.title} />
      {data.listOfColumns.length === 0 && (
        <p className="mb-3 text-stone-600">This board has no columns yet. Add the first one below.</p>
      )}
      <KanbanBoardColumns
        kanbanBoardId={data.kanbanDto.id}
        columns={data.listOfColumns}
        cards={cardsResult.cards}
        allTags={allTags}
      />
    </>
  );
}

export default function KanbanBoardPage({ params }: PageProps<"/kanban-module/[kanbanId]">) {
  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-6">
      <Link href="/kanban-module" className="text-sm text-stone-600 hover:text-stone-900 transition-colors">
         All boards
      </Link>

      <div className="mt-3">
        <Suspense fallback={<p className="text-stone-600">Loading...</p>}>
          {params.then(({ kanbanId }) => (
            <Board kanbanId={kanbanId} />
          ))}
        </Suspense>
      </div>
    </div>
  );
}
