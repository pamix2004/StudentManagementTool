import { Suspense } from "react";
import { unstable_rethrow } from "next/navigation";
import Link from "next/link";
import { fetchApi } from "@/lib/apiClient";
import KanbanBoardColumns, { KanbanColumnData } from "@/components/features/KanbanBoardColumns";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

type KanbanBoardData = {
  kanbanDto: { id: number; title: string };
  listOfColumns: KanbanColumnData[];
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

  return (
    <>
      <h1 className="mb-4 text-xl font-semibold">{data.kanbanDto.title}</h1>
      {data.listOfColumns.length === 0 ? (
        <p className="text-stone-600">This board has no columns yet.</p>
      ) : (
        <KanbanBoardColumns columns={data.listOfColumns} />
      )}
    </>
  );
}

export default function KanbanBoardPage({ params }: PageProps<"/kanban-module/[kanbanId]">) {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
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
