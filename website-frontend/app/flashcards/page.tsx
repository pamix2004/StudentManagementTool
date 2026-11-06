import { Suspense } from "react";
import DecksList from "@/components/features/DecksList";
import { getDecks } from "@/lib/api/decks";

async function Decks() {
  const result = await getDecks();

  if (!result.ok) {
    return <p className="text-red-700">{result.message}</p>;
  }

  return <DecksList decks={result.decks} />;
}

export default function FlashcardsPage() {
  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold">Flashcard decks</h1>
      <Suspense fallback={<p className="text-stone-600">Loading...</p>}>
        <Decks />
      </Suspense>
    </div>
  );
}
