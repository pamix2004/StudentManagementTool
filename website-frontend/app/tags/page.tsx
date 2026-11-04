import { Suspense } from "react";
import TagsList from "@/components/features/TagsList";
import { getTags } from "@/lib/api/tags";

async function Tags() {
  const result = await getTags();

  if (!result.ok) {
    return <p className="text-red-700">{result.message}</p>;
  }

  return <TagsList tags={result.tags} />;
}

export default function TagsPage() {
  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">Tags</h1>
      <Suspense fallback={<p className="text-stone-600">Loading...</p>}>
        <Tags />
      </Suspense>

      

    </div>
  );
}
