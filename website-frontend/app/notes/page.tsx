import { Suspense } from "react";
import NotesGrid from "@/components/features/NotesGrid";
import { getNotes } from "@/lib/api/notes";

async function Notes() {
  const result = await getNotes();

  if (!result.ok) {
    return <p className="text-red-700">{result.message}</p>;
  }

  return <NotesGrid notes={result.notes} />;
}

export default function NotesPage() {
  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">Notes</h1>
      <Suspense fallback={<p className="text-stone-600">Loading...</p>}>
        <Notes />
      </Suspense>
    </div>
  );
}
