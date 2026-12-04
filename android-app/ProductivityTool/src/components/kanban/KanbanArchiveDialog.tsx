import { generateKeyBetween } from "fractional-indexing";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formStyles } from "@/components/calendarEventFormStyles";
import { deleteKanbanCard, getArchivedKanbanCards, restoreKanbanCard } from "@/lib/api/kanbanCards";
import { PRIORITY_BADGE, formatDeadline } from "@/lib/kanban";
import type { ArchivedKanbanCard, KanbanCard, KanbanColumn } from "@/lib/types";

type Props = {
  kanbanBoardId: number;
  // All columns of the board, sorted by position. An archived card can be restored into any of them.
  columns: KanbanColumn[];
  // The cards on the board, sorted by position. A restored card is put after the last card of its new column.
  cards: KanbanCard[];
  // Called after the backend restored a card. The screen adds it to the board.
  onRestored: (card: KanbanCard) => void;
  onClose: () => void;
};

// The archive of a board. Lists the archived cards; tapping a column under a card puts the card back at the
// bottom of that column, "Delete" removes it for good. The list is loaded every time the archive opens,
// so cards archived on the website in the meantime are shown too.
export default function KanbanArchiveDialog({ kanbanBoardId, columns, cards, onRestored, onClose }: Props) {
  const insets = useSafeAreaInsets();
  // null while the archive is loading.
  const [archivedCards, setArchivedCards] = useState<ArchivedKanbanCard[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // The card that is being restored or deleted right now. Only one request runs at a time.
  const [busyCardId, setBusyCardId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Loads the archive once when it opens. The dialog is unmounted when it closes, so the next opening loads it again.
  useEffect(() => {
    // Set when the archive closes before the answer arrives, then the answer is ignored.
    let cancelled = false;

    getArchivedKanbanCards(kanbanBoardId).then((result) => {
      if (cancelled) {
        return;
      }
      if (result.ok) {
        setArchivedCards(result.cards);
      } else {
        setLoadError(result.message);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [kanbanBoardId]);

  function removeFromList(cardId: number) {
    setArchivedCards((current) => {
      if (current === null) {
        return null;
      }
      const remaining: ArchivedKanbanCard[] = [];
      for (const card of current) {
        if (card.id !== cardId) {
          remaining.push(card);
        }
      }
      return remaining;
    });
  }

  async function restoreTo(cardId: number, columnId: number) {
    if (busyCardId !== null) {
      return;
    }

    // The restored card goes to the bottom of the column, so its key is placed after the last card there.
    // The cards are sorted by position, so the last one found is the last in the column.
    let lastPosition: string | null = null;
    for (const card of cards) {
      if (card.kanbanColumnId === columnId) {
        lastPosition = card.position;
      }
    }
    const position = generateKeyBetween(lastPosition, null);

    setBusyCardId(cardId);
    setError(null);
    const result = await restoreKanbanCard(cardId, columnId, position);
    setBusyCardId(null);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    removeFromList(cardId);
    onRestored(result.card);
  }

  // The same native dialog as when deleting a card from the board.
  function confirmDelete(card: ArchivedKanbanCard) {
    Alert.alert("Delete card", `Delete the card "${card.title}"? This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteCard(card.id) },
    ]);
  }

  async function deleteCard(cardId: number) {
    if (busyCardId !== null) {
      return;
    }

    setBusyCardId(cardId);
    setError(null);
    const result = await deleteKanbanCard(cardId);
    setBusyCardId(null);

    if (!result.ok) {
      setError(result.message);
      return;
    }
    removeFromList(cardId);
  }

  // Also called by the Android back button. Ignored while a request runs, so its result is not lost.
  function handleClose() {
    if (busyCardId === null) {
      onClose();
    }
  }

  function renderCard(card: ArchivedKanbanCard) {
    const isBusy = busyCardId === card.id;
    const anyBusy = busyCardId !== null;

    let priorityBadge = null;
    if (card.priority !== null) {
      const badge = PRIORITY_BADGE[card.priority];
      priorityBadge = (
        <Text style={[styles.badge, { color: badge.color, backgroundColor: badge.backgroundColor }]}>{badge.label}</Text>
      );
    }

    const details: string[] = [];
    if (card.archivedAt !== null) {
      details.push(`Archived ${formatDeadline(card.archivedAt)}`);
    }
    if (card.deadline !== null) {
      details.push(`Due ${formatDeadline(card.deadline)}`);
    }

    let detailsText = null;
    if (details.length > 0) {
      detailsText = <Text style={formStyles.timeLabel}>{details.join("  ·  ")}</Text>;
    }

    let tagsText = null;
    if (card.tags.length > 0) {
      const tagNames: string[] = [];
      for (const tag of card.tags) {
        tagNames.push(tag.name);
      }
      tagsText = <Text style={styles.tags}>{tagNames.join(", ")}</Text>;
    }

    // Without columns there is nowhere to put the card back.
    let restoreContent;
    if (columns.length === 0) {
      restoreContent = <Text style={formStyles.message}>Add a column to the board to restore this card.</Text>;
    } else {
      restoreContent = (
        <View style={formStyles.chips}>
          {columns.map((column) => (
            <Pressable
              key={column.id}
              style={[formStyles.chip, formStyles.chipAdd, anyBusy && formStyles.disabled]}
              onPress={() => restoreTo(card.id, column.id)}
              disabled={anyBusy}
              accessibilityLabel={`Restore to column ${column.title}`}
            >
              <Text style={formStyles.chipText}>{column.title}</Text>
            </Pressable>
          ))}
        </View>
      );
    }

    let busyIndicator = null;
    if (isBusy) {
      busyIndicator = <ActivityIndicator color="#C2652A" />;
    }

    return (
      <View key={card.id} style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>{card.title}</Text>
          {priorityBadge}
        </View>
        {detailsText}
        {tagsText}

        <Text style={formStyles.sectionLabel}>
          Restore to <Text style={formStyles.sectionHint}>(at the bottom of the column)</Text>
        </Text>
        {restoreContent}

        <View style={styles.cardFooter}>
          {busyIndicator}
          <Pressable
            style={[styles.deleteButton, anyBusy && formStyles.disabled]}
            onPress={() => confirmDelete(card)}
            disabled={anyBusy}
            accessibilityRole="button"
            accessibilityLabel={`Delete card ${card.title}`}
          >
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  let content;
  if (loadError !== null) {
    content = <Text style={formStyles.error}>{loadError}</Text>;
  } else if (archivedCards === null) {
    content = <ActivityIndicator color="#C2652A" />;
  } else if (archivedCards.length === 0) {
    content = <Text style={formStyles.message}>No archived cards on this board.</Text>;
  } else {
    content = archivedCards.map((card) => renderCard(card));
  }

  let errorText = null;
  if (error !== null) {
    errorText = <Text style={formStyles.error}>{error}</Text>;
  }

  return (
    <Modal visible animationType="slide" onRequestClose={handleClose}>
      {/* The modal covers the whole display, the insets keep the content away from the status and navigation bars. */}
      <View style={[formStyles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={formStyles.header}>
          <Pressable onPress={handleClose} disabled={busyCardId !== null} hitSlop={8}>
            <Text style={formStyles.headerAction}>Close</Text>
          </Pressable>

          <Text style={formStyles.heading}>Archived cards</Text>

          {/* Keeps the heading centered, the header has an action on both sides in the other dialogs. */}
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView contentContainerStyle={formStyles.form}>
          <Text style={formStyles.message}>Archived cards are not in any column, deleting a column does not delete them.</Text>
          {errorText}
          {content}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  headerSpacer: {
    width: 48,
  },
  card: {
    gap: 8,
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    padding: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#3D2E22",
  },
  badge: {
    overflow: "hidden",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontSize: 12,
    fontWeight: "600",
  },
  tags: {
    fontSize: 14,
    color: "#7A6A5C",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 12,
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: "#E8C4C0",
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 14,
  },
  deleteText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#B3261E",
  },
});
