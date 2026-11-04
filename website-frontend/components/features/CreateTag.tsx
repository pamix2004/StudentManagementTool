"use client";

// Client component because it keeps the typed name, the saving state and the error message.

import { SubmitEvent, useState } from "react";
import { createTagAction } from "@/app/tags/actions";
import type { Tag } from "@/lib/types";

export default function CreateTag({ onCreated }: { onCreated: (tag: Tag) => void }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (name.trim() === "") {
      return;
    }

    setSaving(true);
    const result = await createTagAction(name);
    setSaving(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    // Use the tag returned by the backend, so it has the real database id.
    setError(null);
    setName("");
    onCreated(result.tag);
  }

  let addLabel = "Add tag";
  if (saving) {
    addLabel = "Adding...";
  }

  let errorMessage = null;
  if (error !== null) {
    errorMessage = (
      <p role="alert" className="mt-2 rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
        {error}
      </p>
    );
  }

  return (
    <div className="mb-4">
      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New tag name"
          maxLength={255}
          aria-label="New tag name"
          className="w-full min-w-0 rounded border border-peach bg-cream px-2 py-1.5 text-sm text-stone-800 placeholder:text-stone-500 transition-colors duration-200 focus:border-accent focus:outline-none sm:w-auto sm:flex-1"
        />
        <button
          type="submit"
          disabled={name.trim() === "" || saving}
          className="rounded-md bg-accent px-2.5 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {addLabel}
        </button>
      </form>
      {errorMessage}
    </div>
  );
}
