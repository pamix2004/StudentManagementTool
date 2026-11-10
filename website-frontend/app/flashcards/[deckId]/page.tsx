import { Suspense } from "react";
import Link from "next/link";
import DeckHeader from "@/components/features/DeckHeader";
import FlashcardsList from "@/components/features/FlashcardsList";
import { getDeck } from "@/lib/api/decks";
import { getFlashcards } from "@/lib/api/flashcards";

async function Deck({ params }: { params: Promise<{ deckId: string }> }) {
  // params is a Promise in this Next.js version, it has to be awaited to read the URL value.
  const routeParams = await params;
  const deckId = Number(routeParams.deckId);

  // e.g. /flashcards/abc, the backend would reject it anyway.
  if (!Number.isInteger(deckId) || deckId <= 0) {
    return <p className="text-red-700">This deck was not found.</p>;
  }

  const deckResult = await getDeck(deckId);
  if (!deckResult.ok) {
    return <p className="text-red-700">{deckResult.message}</p>;
  }

  const flashcardsResult = await getFlashcards(deckId);
  if (!flashcardsResult.ok) {
    return <p className="text-red-700">{flashcardsResult.message}</p>;
  }

  return (
    <>
      <DeckHeader deck={deckResult.deck} />
      <FlashcardsList deckId={deckId} flashcards={flashcardsResult.flashcards} />
    </>
  );
}

export default function DeckPage({ params }: PageProps<"/flashcards/[deckId]">) {
  return (
    <div className="max-w-6xl mx-auto w-full px-4 py-6">
      <Link href="/flashcards" className="text-sm text-stone-600 transition-colors duration-200 hover:text-stone-900">
        All decks
      </Link>

      <div className="mt-3">
        <Suspense fallback={<p className="text-stone-600">Loading...</p>}>
          <Deck params={params} />
        </Suspense>
      </div>
    </div>
  );
}
