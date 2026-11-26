import type { Tag } from "@/lib/types";

// Decides if an item (Kanban card, note, calendar event) is shown while the tag filter is used.
// No selected tags means "all tags", so everything is shown. Otherwise the item needs at least one
// of the selected tags. The website uses the same rule.
export function matchesTagFilter(itemTags: Tag[], selectedTagIds: number[]): boolean {
  if (selectedTagIds.length === 0) {
    return true;
  }

  for (const tag of itemTags) {
    if (selectedTagIds.includes(tag.id)) {
      return true;
    }
  }
  return false;
}
