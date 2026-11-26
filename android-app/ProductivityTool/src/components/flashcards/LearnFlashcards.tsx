import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { answerFlashcard } from "@/lib/api/flashcards";
import type { Flashcard } from "@/lib/types";

// "learning"     - a card is shown and waits for the user's answer.
// "roundSummary" - the round has ended and some cards were answered wrong.
// "finished"     - every card has been answered correctly.
type LearningPhase = "learning" | "roundSummary" | "finished";

type Props = {
  deckTitle: string;
  // The cards of the deck at the moment learning started. The list must not be empty.
  flashcards: Flashcard[];
  // Called with the flashcard returned by the backend after an answer was saved (with the new counters).
  onAnswerSaved: (flashcard: Flashcard) => void;
  onClose: () => void;
};

// Full screen learning session. The user goes through the cards of the round one by one.
// Cards marked as incorrect are collected and become the next round. Learning ends when a round has no
// incorrect cards. The website works the same way. Only every single answer is sent to the backend.
export default function LearnFlashcards({ deckTitle, flashcards, onAnswerSaved, onClose }: Props) {
  const insets = useSafeAreaInsets();

  const [roundCards, setRoundCards] = useState<Flashcard[]>(flashcards);
  const [roundNumber, setRoundNumber] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [backVisible, setBackVisible] = useState(false);
  // Becomes true the first time the answer of the current card is shown and stays true even if the user turns
  // the card back to the question. Only then can the user mark the answer.
  const [answerRevealed, setAnswerRevealed] = useState(false);
  // Cards marked as incorrect in the current round. They are repeated in the next round.
  const [incorrectCards, setIncorrectCards] = useState<Flashcard[]>([]);
  const [phase, setPhase] = useState<LearningPhase>("learning");
  // Shown when at least one answer could not be saved. Learning still continues.
  const [saveError, setSaveError] = useState<string | null>(null);

  function toggleSide() {
    if (!backVisible) {
      setAnswerRevealed(true);
    }
    setBackVisible(!backVisible);
  }

  // Sends one answer to the backend. It is not awaited in handleAnswer, so the next card is shown right away
  // and the user does not wait for the server after every tap.
  async function saveAnswer(card: Flashcard, answeredCorrectly: boolean) {
    const result = await answerFlashcard(card.deckId, card.id, answeredCorrectly);
    if (!result.ok) {
      setSaveError(result.message);
      return;
    }
    onAnswerSaved(result.flashcard);
  }

  function handleAnswer(answeredCorrectly: boolean) {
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
  function startNextRound() {
    setRoundCards(incorrectCards);
    setIncorrectCards([]);
    setCurrentIndex(0);
    setRoundNumber(roundNumber + 1);
    setPhase("learning");
  }

  // Starts again from the first round with all cards of the deck.
  function restart() {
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
      <View style={styles.summary}>
        <Text style={styles.completedBadge}>Completed</Text>
        <Text style={styles.summaryHeading}>All flashcards learned!</Text>
        <Text style={styles.summaryText}>{roundsLabel}</Text>
        <View style={styles.summaryButtons}>
          <Pressable style={styles.secondaryButton} onPress={restart}>
            <Text style={styles.secondaryButtonText}>Learn again</Text>
          </Pressable>
          <Pressable style={styles.primaryButton} onPress={onClose}>
            <Text style={styles.primaryButtonText}>Close</Text>
          </Pressable>
        </View>
      </View>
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
      <View style={styles.summary}>
        <Text style={styles.summaryHeading}>Round {roundNumber} finished</Text>
        <View style={styles.resultRow}>
          <View style={styles.result}>
            <Text style={[styles.resultNumber, styles.correctText]}>{correctCount}</Text>
            <Text style={styles.correctText}>correct</Text>
          </View>
          <View style={styles.result}>
            <Text style={[styles.resultNumber, styles.incorrectText]}>{incorrectCards.length}</Text>
            <Text style={styles.incorrectText}>incorrect</Text>
          </View>
        </View>
        <Text style={styles.summaryText}>The next round contains only the flashcards you did not know.</Text>
        <View style={styles.summaryButtons}>
          <Pressable style={styles.secondaryButton} onPress={onClose}>
            <Text style={styles.secondaryButtonText}>Stop learning</Text>
          </Pressable>
          <Pressable style={styles.primaryButton} onPress={startNextRound}>
            <Text style={styles.primaryButtonText}>{repeatLabel}</Text>
          </Pressable>
        </View>
      </View>
    );
  } else {
    const currentCard = roundCards[currentIndex];
    const correctSoFar = currentIndex - incorrectCards.length;
    // The progress bar has a green part for correct and a red part for incorrect answers of this round.
    const correctPercent = (correctSoFar / roundCards.length) * 100;
    const incorrectPercent = (incorrectCards.length / roundCards.length) * 100;

    let toggleLabel: string;
    if (backVisible) {
      toggleLabel = "Show question";
    } else {
      toggleLabel = "Show answer";
    }

    // The Incorrect / Correct buttons appear only after the answer was shown.
    // Before that a hint of the same height is shown, so the layout does not jump.
    let answerButtons;
    if (answerRevealed) {
      answerButtons = (
        <View style={styles.answerRow}>
          <Pressable
            style={({ pressed }) => [styles.answerButton, styles.incorrectButton, pressed && styles.incorrectPressed]}
            onPress={() => handleAnswer(false)}
          >
            <Text style={[styles.answerText, styles.incorrectText]}>Incorrect</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.answerButton, styles.correctButton, pressed && styles.correctPressed]}
            onPress={() => handleAnswer(true)}
          >
            <Text style={[styles.answerText, styles.correctText]}>Correct</Text>
          </Pressable>
        </View>
      );
    } else {
      answerButtons = (
        <View style={styles.answerRow}>
          <Text style={styles.hint}>Show the answer, then mark whether you knew it.</Text>
        </View>
      );
    }

    content = (
      <View style={styles.learning}>
        <View style={styles.progressInfo}>
          <Text style={styles.progressText}>Round {roundNumber}</Text>
          <Text style={styles.progressText}>
            Card {currentIndex + 1} of {roundCards.length}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressCorrect, { width: `${correctPercent}%` }]} />
          <View style={[styles.progressIncorrect, { width: `${incorrectPercent}%` }]} />
        </View>

        <FlipCard
          // A new key for every card, so the next card is mounted fresh with the front side shown.
          key={`${roundNumber}-${currentCard.id}`}
          flashcard={currentCard}
          backVisible={backVisible}
          onToggle={toggleSide}
        />

        <Pressable style={styles.secondaryButton} onPress={toggleSide}>
          <Text style={styles.secondaryButtonText}>{toggleLabel}</Text>
        </Pressable>

        {answerButtons}
      </View>
    );
  }

  let saveErrorMessage = null;
  if (saveError !== null) {
    saveErrorMessage = <Text style={styles.error}>{saveError}</Text>;
  }

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.header}>
          <Text style={styles.heading} numberOfLines={1}>
            Learning: {deckTitle}
          </Text>
          <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Close">
            <Text style={styles.closeText}>Close</Text>
          </Pressable>
        </View>
        <View style={styles.body}>
          {saveErrorMessage}
          {content}
        </View>
      </View>
    </Modal>
  );
}

// Half of the flip. The card turns 90 degrees until it is edge-on, the side is switched, and it turns the
// remaining 90 degrees. This way only one side is ever rendered, which works reliably on Android.
const HALF_FLIP_MS = 120;

// The card itself. Tapping it turns it around to the other side.
function FlipCard({ flashcard, backVisible, onToggle }: { flashcard: Flashcard; backVisible: boolean; onToggle: () => void }) {
  // The side that is drawn right now. During the animation it lags behind backVisible until the card is edge-on.
  const [showsBack, setShowsBack] = useState(backVisible);
  // -1 ... 0 ... 1 is mapped to -90deg ... 0deg ... 90deg. Created once and kept between renders.
  const [rotation] = useState(function () {
    return new Animated.Value(0);
  });
  const [reduceMotion, setReduceMotion] = useState(false);

  // Asked once: users who turned on "Remove animations" in the system settings get the side switched without a flip.
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
  }, []);

  // Refs instead of state, because they are read inside the animation callbacks, which would otherwise see old values.
  // wantsBack: the side the user wants to see now (they may tap again while the card is turning).
  // drawsBack: the side that is drawn, the same value as showsBack.
  const wantsBack = useRef(backVisible);
  const drawsBack = useRef(backVisible);
  const isFlipping = useRef(false);

  function flip() {
    isFlipping.current = true;
    Animated.timing(rotation, { toValue: 1, duration: HALF_FLIP_MS, useNativeDriver: true }).start(() => {
      drawsBack.current = wantsBack.current;
      setShowsBack(wantsBack.current);
      rotation.setValue(-1);
      Animated.timing(rotation, { toValue: 0, duration: HALF_FLIP_MS, useNativeDriver: true }).start(() => {
        isFlipping.current = false;
        // The user tapped again during the second half of the flip, so the card turns once more.
        if (wantsBack.current !== drawsBack.current) {
          flip();
        }
      });
    });
  }

  // Runs when the parent turns the card.
  useEffect(() => {
    wantsBack.current = backVisible;
    // Without animations the side is taken straight from backVisible when rendering, see drawnSideIsBack below.
    if (reduceMotion) {
      drawsBack.current = backVisible;
      return;
    }
    // A running flip picks up the latest wanted side by itself.
    if (isFlipping.current || backVisible === drawsBack.current) {
      return;
    }
    flip();
    // Only a change of backVisible starts a flip, reduceMotion is read once at the start.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backVisible]);

  const rotateY = rotation.interpolate({ inputRange: [-1, 0, 1], outputRange: ["-90deg", "0deg", "90deg"] });

  let drawnSideIsBack: boolean;
  if (reduceMotion) {
    drawnSideIsBack = backVisible;
  } else {
    drawnSideIsBack = showsBack;
  }

  let sideLabel: string;
  let sideText: string;
  if (drawnSideIsBack) {
    sideLabel = "Back";
    sideText = flashcard.back;
  } else {
    sideLabel = "Front";
    sideText = flashcard.front;
  }

  return (
    <Animated.View style={[styles.cardWrapper, { transform: [{ perspective: 1000 }, { rotateY: rotateY }] }]}>
      <Pressable
        style={[styles.card, drawnSideIsBack && styles.cardBack]}
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel="Turn the flashcard around"
      >
        <Text style={styles.sideLabel}>{sideLabel}</Text>
        {/* Long texts scroll inside the card, a short text is centered. */}
        <ScrollView contentContainerStyle={styles.cardContent}>
          <Text style={styles.cardText}>{sideText}</Text>
        </ScrollView>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FBF7F2",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#E8D5C4",
  },
  heading: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: "#3D2E22",
  },
  closeText: {
    fontSize: 16,
    color: "#C2652A",
  },
  body: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  error: {
    borderWidth: 1,
    borderColor: "#E9B8B3",
    borderRadius: 8,
    backgroundColor: "#FBEAE8",
    padding: 10,
    color: "#B3261E",
  },
  learning: {
    flex: 1,
    gap: 12,
  },
  progressInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  progressText: {
    fontSize: 14,
    color: "#7A6A5C",
  },
  progressTrack: {
    flexDirection: "row",
    height: 6,
    overflow: "hidden",
    borderRadius: 3,
    backgroundColor: "#E8D5C4",
  },
  progressCorrect: {
    height: "100%",
    backgroundColor: "#7BB77E",
  },
  progressIncorrect: {
    height: "100%",
    backgroundColor: "#D9534F",
  },
  cardWrapper: {
    flex: 1,
  },
  card: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    padding: 16,
  },
  cardBack: {
    backgroundColor: "#FFF8F1",
  },
  sideLabel: {
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "#A8998B",
  },
  cardContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingVertical: 12,
  },
  cardText: {
    fontSize: 20,
    color: "#3D2E22",
    textAlign: "center",
  },
  answerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    minHeight: 52,
  },
  hint: {
    fontSize: 14,
    color: "#7A6A5C",
    textAlign: "center",
  },
  answerButton: {
    flex: 1,
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    paddingVertical: 14,
  },
  incorrectButton: {
    borderColor: "#E9B8B3",
  },
  incorrectPressed: {
    backgroundColor: "#FBEAE8",
  },
  correctButton: {
    borderColor: "#B5D8B7",
  },
  correctPressed: {
    backgroundColor: "#EAF5EA",
  },
  answerText: {
    fontSize: 16,
    fontWeight: "600",
  },
  correctText: {
    color: "#2E7D32",
  },
  incorrectText: {
    color: "#B3261E",
  },
  summary: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 8,
  },
  completedBadge: {
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: "#EAF5EA",
    paddingHorizontal: 12,
    paddingVertical: 4,
    fontSize: 14,
    fontWeight: "600",
    color: "#2E7D32",
  },
  summaryHeading: {
    fontSize: 22,
    fontWeight: "700",
    color: "#3D2E22",
    textAlign: "center",
  },
  summaryText: {
    fontSize: 15,
    color: "#7A6A5C",
    textAlign: "center",
  },
  resultRow: {
    flexDirection: "row",
    gap: 32,
  },
  result: {
    alignItems: "center",
  },
  resultNumber: {
    fontSize: 28,
    fontWeight: "700",
  },
  summaryButtons: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 12,
    marginTop: 8,
  },
  primaryButton: {
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "#C2652A",
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  secondaryButton: {
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  secondaryButtonText: {
    fontSize: 16,
    color: "#3D2E22",
  },
});
