import { Suspense } from "react";
import NotesGrid from "@/components/features/NotesGrid";
import { getNotes } from "@/lib/api/notes";
import { getTags } from "@/lib/api/tags";
import type { Tag } from "@/lib/types";

async function Notes() {
  const result = await getNotes();

  if (!result.ok) {
    return <p className="text-red-700">{result.message}</p>;
  }

  // The tags are only needed for the tag filter. If they cannot be loaded, the notes are still shown
  // and the filter says it is unavailable.
  const tagsResult = await getTags();
  let allTags: Tag[] | null = null;
  if (tagsResult.ok) {
    allTags = tagsResult.tags;
  }

  return <NotesGrid notes={result.notes} allTags={allTags} />;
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
