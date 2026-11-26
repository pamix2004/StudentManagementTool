import { Suspense } from "react";
import Calendar from "@/components/features/Calendar";
import { getTags } from "@/lib/api/tags";
import type { Tag } from "@/lib/types";

async function CalendarWithTags() {
  // The tags are only needed for the tag filter. If they cannot be loaded, the calendar is still shown
  // and the filter says it is unavailable.
  const tagsResult = await getTags();
  let allTags: Tag[] | null = null;
  if (tagsResult.ok) {
    allTags = tagsResult.tags;
  }

  return <Calendar allTags={allTags} />;
}

export default function CalendarPage() {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading calendar...</p>}>
      <CalendarWithTags />
    </Suspense>
  );
}
