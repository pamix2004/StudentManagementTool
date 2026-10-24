import { Suspense } from "react";
import { unstable_rethrow} from "next/navigation";
import { fetchApi } from "@/lib/apiClient";
import Link from 'next/link'


const API_URL = process.env.API_URL ?? "http://localhost:8080";

type Tag = { id: number; name: string };
type KanbanBoard = { id: number; title: string };

async function Tags() {
  let tags: Tag[] = [];
  let error = "";
  try {
    const res = await fetchApi(`${API_URL}/core-service/tag`);
    if (res.ok) {
      tags = await res.json();
    } else {
      error = `Could not load tags (status ${res.status}).`;
    }
  } catch (err) {
    unstable_rethrow(err);
    error = "Could not load tags. Is the server running?";
  }

  if (error) {
    return <p className="text-red-700">{error}</p>;
  }

  if (tags.length === 0) {
    return <p className="text-stone-600">No tags yet.</p>;
  }

  return (
    <ul className="list-disc pl-5">
      {tags.map((tag) => (
        <li key={tag.id}>{tag.name}</li>
      ))}
    </ul>
  );
}

async function KanbanBoards() {
  let boards: KanbanBoard[] = [];
  let error = "";
  try {
    const res = await fetchApi(`${API_URL}/core-service/kanban`);
    if (res.ok) {
      boards = await res.json();
    } else {
      error = `Could not load kanban boards (status ${res.status}).`;
    }
  } catch (err) {
    unstable_rethrow(err);
    error = "Could not load kanban boards. Is the server running?";
  }

  if (error) {
    return <p className="text-red-700">{error}</p>;
  }

  if (boards.length === 0) {
    return <p className="text-stone-600">No kanban boards yet.</p>;
  }

  return (
    <ul className="list-disc pl-5">
      {boards.map((board) => (
        <li key={board.id}>
          <Link href={`/kanban-module/${board.id}`}>
          Link
          </Link>
          {board.id} {board.title}
        </li>
      ))}
    </ul>
  );
}

export default function KanbanModulePage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <h1 className="text-2xl font-semibold">Kanban module page</h1>

      <section>
        <h2 className="text-lg font-medium mb-2">Tags</h2>
        <Suspense fallback={<p className="text-stone-600">Loading...</p>}>
          <Tags />
        </Suspense>
      </section>

      <section>
        <h2 className="text-lg font-medium mb-2">Kanban boards</h2>
        <Suspense fallback={<p className="text-stone-600">Loading...</p>}>
          <KanbanBoards />
        </Suspense>
      </section>
    </div>
  );
}
