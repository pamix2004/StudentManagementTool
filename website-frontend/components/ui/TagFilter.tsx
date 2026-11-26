"use client";

// A client component: it keeps the dropdown open/closed in state and listens for clicks outside of it.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Tag } from "@/lib/types";

type TagFilterProps = {
  // All tags of the user. null when they could not be loaded, then the filter is shown as unavailable.
  tags: Tag[] | null;
  // Ids of the chosen tags. An empty list means "all tags", nothing is filtered out.
  selectedTagIds: number[];
  onChange: (selectedTagIds: number[]) => void;
  // Used for the "Showing 3 of 10 cards" line under the button.
  shownCount: number;
  totalCount: number;
  // Plural name of the filtered items, e.g. "cards" or "notes".
  itemName: string;
};

// Dropdown with a checkbox for every tag of the user. The filtering itself is done by the parent,
// this component only lets the user pick the tags.
export default function TagFilter({ tags, selectedTagIds, onChange, shownCount, totalCount, itemName }: TagFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  // The button and the dropdown, so a click inside them does not close the dropdown.
  const containerRef = useRef<HTMLDivElement>(null);

  // While the dropdown is open, a click anywhere else or the Escape key closes it.
  // The listeners are only added while it is open, so isOpen is the only dependency.
  useEffect(
    function () {
      if (!isOpen) {
        return;
      }

      function handlePointerDown(event: PointerEvent): void {
        const container = containerRef.current;
        if (container === null) {
          return;
        }
        if (event.target instanceof Node && container.contains(event.target)) {
          return;
        }
        setIsOpen(false);
      }

      function handleKeyDown(event: KeyboardEvent): void {
        if (event.key === "Escape") {
          setIsOpen(false);
        }
      }

      document.addEventListener("pointerdown", handlePointerDown);
      document.addEventListener("keydown", handleKeyDown);
      // Called by React when the dropdown closes or the component is removed.
      return function () {
        document.removeEventListener("pointerdown", handlePointerDown);
        document.removeEventListener("keydown", handleKeyDown);
      };
    },
    [isOpen],
  );

  if (tags === null) {
    return (
      <p className="text-sm text-stone-500">Tag filter unavailable: the tags could not be loaded.</p>
    );
  }

  function toggleTag(tagId: number): void {
    const newSelection: number[] = [];
    let wasSelected = false;
    for (const selectedId of selectedTagIds) {
      if (selectedId === tagId) {
        wasSelected = true;
      } else {
        newSelection.push(selectedId);
      }
    }
    if (!wasSelected) {
      newSelection.push(tagId);
    }
    onChange(newSelection);
  }

  function showAll(): void {
    onChange([]);
  }

  // Text on the button: "All tags", the name of the one chosen tag, or "3 tags".
  let buttonLabel: string;
  if (selectedTagIds.length === 0) {
    buttonLabel = "All tags";
  } else if (selectedTagIds.length === 1) {
    buttonLabel = "1 tag";
    for (const tag of tags) {
      if (tag.id === selectedTagIds[0]) {
        buttonLabel = tag.name;
      }
    }
  } else {
    buttonLabel = `${selectedTagIds.length} tags`;
  }

  let buttonClass: string;
  if (selectedTagIds.length > 0) {
    buttonClass = "border-accent";
  } else {
    buttonClass = "border-peach";
  }

  let tagOptions;
  if (tags.length === 0) {
    tagOptions = (
      <p className="px-3 py-2 text-sm text-stone-500">
        You have no tags yet. Create them on the{" "}
        <Link href="/tags" className="text-accent hover:underline">
          Tags
        </Link>{" "}
        page.
      </p>
    );
  } else {
    tagOptions = (
      <ul className="max-h-64 overflow-y-auto py-1">
        {tags.map(function (tag) {
          return (
            <li key={tag.id}>
              <label className="flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm text-stone-800 transition-colors duration-150 hover:bg-sand">
                <input
                  type="checkbox"
                  checked={selectedTagIds.includes(tag.id)}
                  onChange={() => toggleTag(tag.id)}
                  className="accent-accent"
                />
                <span className="min-w-0 wrap-break-word">{tag.name}</span>
              </label>
            </li>
          );
        })}
      </ul>
    );
  }

  let dropdown = null;
  if (isOpen) {
    dropdown = (
      <div className="absolute left-0 top-full z-30 mt-1 w-64 rounded-md border border-peach bg-cream shadow-md motion-safe:animate-[fade-in_150ms_ease-out]">
        <label className="flex cursor-pointer items-center gap-2 border-b border-peach px-3 py-2 text-sm font-medium text-stone-800 transition-colors duration-150 hover:bg-sand">
          <input
            type="checkbox"
            checked={selectedTagIds.length === 0}
            onChange={showAll}
            className="accent-accent"
          />
          All tags
        </label>
        {tagOptions}
        <p className="border-t border-peach px-3 py-2 text-xs text-stone-500">
          Shows {itemName} with at least one of the selected tags.
        </p>
      </div>
    );
  }

  let summary = null;
  if (selectedTagIds.length > 0) {
    summary = (
      <span className="text-sm text-stone-600">
        Showing {shownCount} of {totalCount} {itemName}.{" "}
        <button type="button" onClick={showAll} className="text-accent hover:underline">
          Show all
        </button>
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          className={`flex items-center gap-1.5 rounded-md border bg-sand px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach ${buttonClass}`}
        >
          <span className="text-stone-600">Tags:</span>
          <span className="max-w-40 truncate">{buttonLabel}</span>
          <span aria-hidden="true" className="text-xs text-stone-500">
            ▾
          </span>
        </button>
        {dropdown}
      </div>
      {summary}
    </div>
  );
}
