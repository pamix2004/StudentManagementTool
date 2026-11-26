"use client";

// Client component because the learning session (current card, which side is shown,
// which cards were answered wrong) lives in the browser. Only every single answer is sent
// to the backend, which increases the correct / incorrect counter of the flashcard.

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import { answerFlashcardAction } from "@/app/flashcards/[deckId]/actions";
import type { AnswerFlashcardResult } from "@/lib/api/flashcards";
import type { Flashcard } from "@/lib/types";

const secondaryButtonClass =
  "rounded-md border border-peach bg-cream px-3 py-1.5 text-sm text-stone-800 transition-colors duration-200 hover:bg-peach";
const primaryButtonClass =
  "rounded-md bg-accent px-3 py-1.5 text-sm text-white transition-colors duration-200 hover:bg-accent-hover";
const incorrectButtonClass =
  "flex-1 rounded-md border border-red-500/40 bg-cream px-3 py-2 text-sm font-medium text-red-700 transition-colors duration-200 hover:bg-red-500/10";
const correctButtonClass =
  "flex-1 rounded-md border border-green-600/40 bg-cream px-3 py-2 text-sm font-medium text-green-700 transition-colors duration-200 hover:bg-green-600/10";

// "learning"     - a card is shown and waits for the user's answer.
// "roundSummary" - the round has ended and some cards were answered wrong.
// "finished"     - every card has been answered correctly.
type LearningPhase = "learning" | "roundSummary" | "finished";

// The user goes through the cards of the round one by one. Cards marked as incorrect are
// collected and become the next round. Learning ends when a round has no incorrect cards.
export default function ModalForLearningFlashcards({
  flashcards,
  onAnswerSaved,
  onClose,
}: {
  // The cards of the deck at the moment learning started. The list must not be empty.
  flashcards: Flashcard[];
  // Called with the flashcard returned by the backend after an answer was saved (with the new counters).
  onAnswerSaved: (flashcard: Flashcard) => void;
  onClose: () => void;
}) {
  const [roundCards, setRoundCards] = useState<Flashcard[]>(flashcards);
  const [roundNumber, setRoundNumber] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [backVisible, setBackVisible] = useState(false);
  // Becomes true the first time the answer of the current card is shown and stays true even if
  // the user turns the card back to the question. Only then can the user mark the answer.
  const [answerRevealed, setAnswerRevealed] = useState(false);
  // Cards marked as incorrect in the current round. They are repeated in the next round.
  const [incorrectCards, setIncorrectCards] = useState<Flashcard[]>([]);
  const [phase, setPhase] = useState<LearningPhase>("learning");
  // Shown when at least one answer could not be saved. Learning still continues.
  const [saveError, setSaveError] = useState<string | null>(null);

    // How many cards of the current round have been answered so far.
    // After the last answer, currentIndex stays on the last card (it is not increased),
    // so outside the "learning" phase the whole round counts as answered.
    let answeredCount: number;
    if (phase === "learning") {
    answeredCount = currentIndex;
    } else {
    answeredCount = roundCards.length;
    }
    const correctSoFar = answeredCount - incorrectCards.length;


  // Turns the card to the other side. Used by clicking the card and by the "Show answer" button.
  function toggleSide(): void {
    if (!backVisible) {
      setAnswerRevealed(true);
    }
    setBackVisible(!backVisible);
  }

  // Sends one answer to the backend. It is not awaited in handleAnswer, so the next card is shown
  // right away and the user does not wait for the server after every click.
  async function saveAnswer(card: Flashcard, answeredCorrectly: boolean): Promise<void> {
    let result: AnswerFlashcardResult;
    try {
      result = await answerFlashcardAction(card.deckId, card.id, answeredCorrectly);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not save the answer. Please check your connection." };
    }

    if (!result.ok) {
      setSaveError(result.message);
      return;
    }
    onAnswerSaved(result.flashcard);
  }

  function handleAnswer(answeredCorrectly: boolean): void {
    const currentCard = roundCards[currentIndex];
    saveAnswer(currentCard, answeredCorrectly);

    // A new array instead of push(), because React state must not be changed in place.
    const updatedIncorrectCards: Flashcard[] = [];
    for (const card of incorrectCards) {
      updatedIncorrectCards.push(card);
    }
    if (!answeredCorrectly) {
      updatedIncorrectCards.push(currentCard);
    }
    setIncorrectCards(updatedIncorrectCards);
    setBackVisible(false);
    setAnswerRevealed(false);

    const isLastCardOfRound = currentIndex === roundCards.length - 1;
    if (!isLastCardOfRound) {
      setCurrentIndex(currentIndex + 1);
      return;
    }

    if (updatedIncorrectCards.length === 0) {
      setPhase("finished");
    } else {
      setPhase("roundSummary");
    }
  }

  // Starts the next round with only the cards that were answered wrong.
  function startNextRound(): void {
    setRoundCards(incorrectCards);
    setIncorrectCards([]);
    setCurrentIndex(0);
    setRoundNumber(roundNumber + 1);
    setPhase("learning");
  }

  // Starts again from the first round with all cards of the deck.
  function restart(): void {
    setRoundCards(flashcards);
    setIncorrectCards([]);
    setCurrentIndex(0);
    setRoundNumber(1);
    setBackVisible(false);
    setAnswerRevealed(false);
    setPhase("learning");
  }

  let content;
  if (phase === "finished") {
    let roundsLabel: string;
    if (roundNumber === 1) {
      roundsLabel = "You knew every flashcard on the first try.";
    } else {
      roundsLabel = `You learned all ${flashcards.length} flashcards in ${roundNumber} rounds.`;
    }

    content = (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <p className="rounded-full bg-green-600/10 px-3 py-1 text-sm font-medium text-green-700">Completed</p>
        <p className="text-lg font-semibold text-stone-800">All flashcards learned!</p>
        <p className="text-sm text-stone-600">{roundsLabel}</p>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={restart} className={secondaryButtonClass}>
            Learn again
          </button>
          <button type="button" onClick={onClose} className={primaryButtonClass}>
            Close
          </button>
        </div>
      </div>
    );
  } else if (phase === "roundSummary") {
    const correctCount = roundCards.length - incorrectCards.length;

    let repeatLabel: string;
    if (incorrectCards.length === 1) {
      repeatLabel = "Repeat 1 flashcard";
    } else {
      repeatLabel = `Repeat ${incorrectCards.length} flashcards`;
    }

    content = (
      <div className="flex flex-col items-center gap-3 py-6 text-center">
        <p className="text-lg font-semibold text-stone-800">Round {roundNumber} finished</p>
        <div className="flex gap-6 text-sm">
          <p className="text-green-700">
            <span className="block text-2xl font-semibold">{correctCount}</span>
            correct
          </p>
          <p className="text-red-700">
            <span className="block text-2xl font-semibold">{incorrectCards.length}</span>
            incorrect
          </p>
        </div>
        <p className="text-sm text-stone-600">The next round contains only the flashcards you did not know.</p>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Stop learning
          </button>
          <button type="button" onClick={startNextRound} className={primaryButtonClass}>
            {repeatLabel}
          </button>
        </div>
      </div>
    );
  } else {
    const currentCard = roundCards[currentIndex];
    // Width of the progress bar: how many cards of this round were already answered.
    const progressPercent = (currentIndex / roundCards.length) * 100;

    let toggleLabel: string;
    if (backVisible) {
      toggleLabel = "Show question";
    } else {
      toggleLabel = "Show answer";
    }

    // The Incorrect / Correct buttons appear only after the answer was shown.
    // Before that a short hint of the same height is shown, so the layout does not jump.
    let answerButtons;
    if (answerRevealed) {
      answerButtons = (
        <div className="flex gap-2 motion-safe:animate-[fade-in_150ms_ease-out]">
          <button type="button" onClick={() => handleAnswer(false)} className={incorrectButtonClass}>
            Incorrect
          </button>
          <button type="button" onClick={() => handleAnswer(true)} className={correctButtonClass}>
            Correct
          </button>
        </div>
      );
    } else {
      answerButtons = (
        <p className="border border-transparent py-2 text-center text-sm text-stone-500">
          Show the answer, then mark whether you knew it.
        </p>
      );
    }

    content = (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-sm text-stone-600">
          <span>Round {roundNumber}</span>
          <span>
            Card {currentIndex + 1} of {roundCards.length}
            {/* Correct:{correctSoFar}
            Incorrect:{incorrectCards.length} */}
          </span>
        </div>
        <div className="h-1.5 w-full flex overflow-hidden rounded-full bg-peach">


        <div className={`h-full bg-green-200`}
        style={{flexBasis:`${(correctSoFar/roundCards.length)*100}%`}}
        >
            
        </div>    

        <div className={`h-full bg-accent`}
        style={{flexBasis:`${(incorrectCards.length/roundCards.length)*100}%`}}
        >
            
        </div>         

          
          
        </div>

        <FlipCard
          // A new key for every card, so the next card is mounted fresh with the front side shown.
          // Without it the card would rotate back and briefly show the next card's answer.
          key={`${roundNumber}-${currentCard.id}`}
          flashcard={currentCard}
          backVisible={backVisible}
          onToggle={toggleSide}
        />

        <button type="button" onClick={toggleSide} className={secondaryButtonClass}>
          {toggleLabel}
        </button>

        {answerButtons}
      </div>
    );
  }

  let saveErrorMessage = null;
  if (saveError !== null) {
    saveErrorMessage = (
      <p className="mb-3 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-700">
        {saveError}
      </p>
    );
  }

  return (
    <Modal titleId="learn-flashcards-title" onClose={onClose}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="learn-flashcards-title" className="text-lg font-semibold text-stone-800">
          Learning
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          title="Close"
          className="rounded px-2 py-0.5 text-lg leading-none text-stone-500 transition-colors duration-200 hover:bg-peach hover:text-stone-800"
        >
          ×
        </button>
      </div>
      {saveErrorMessage}
      {content}
    </Modal>
  );
}

// The card itself. Clicking it turns it around to the other side.
function FlipCard({
  flashcard,
  backVisible,
  onToggle,
}: {
  flashcard: Flashcard;
  backVisible: boolean;
  onToggle: () => void;
}) {
  let rotationClass: string;
  if (backVisible) {
    rotationClass = "rotate-y-180";
  } else {
    rotationClass = "rotate-y-0";
  }

  // Both sides are placed in the same grid cell, so the card is as tall as the longer side.
  // backface-hidden hides the side that is turned away from the user.
  const sideClass =
    "col-start-1 row-start-1 flex max-h-[50dvh] min-h-48 flex-col overflow-y-auto rounded-md border border-peach bg-sand p-4 backface-hidden";

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label="Turn the flashcard around"
      className="block w-full text-left perspective-[1000px] focus-visible:outline-none motion-safe:animate-[fade-in_150ms_ease-out]"
    >
      <div
        className={`grid transform-3d motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-out ${rotationClass}`}
      >
        <div className={sideClass} aria-hidden={backVisible}>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-stone-500">Front</p>
          {/* pre-wrap keeps the line breaks the user typed. */}
          <p className="m-auto whitespace-pre-wrap break-words text-center text-lg text-stone-800">{flashcard.front}</p>
        </div>
        <div className={`${sideClass} rotate-y-180`} aria-hidden={!backVisible}>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-stone-500">Back</p>
          <p className="m-auto whitespace-pre-wrap break-words text-center text-lg text-stone-800">{flashcard.back}</p>
        </div>
      </div>
    </button>
  );
}
