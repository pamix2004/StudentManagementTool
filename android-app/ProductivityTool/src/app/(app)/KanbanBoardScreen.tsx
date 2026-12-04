import { Stack, useLocalSearchParams } from "expo-router";
import { generateKeyBetween } from "fractional-indexing";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, { useAnimatedRef } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Sortable, { type SortableGridDragEndParams } from "react-native-sortables";
import AddKanbanCardForm, { type NewCardValues } from "@/components/kanban/AddKanbanCardForm";
import KanbanColumnDialog from "@/components/kanban/KanbanColumnDialog";
import KanbanArchiveDialog from "@/components/kanban/KanbanArchiveDialog";
import KanbanCardDetails from "@/components/kanban/KanbanCardDetails";
import KanbanColumnView from "@/components/kanban/KanbanColumnView";
import TitleDialog from "@/components/kanban/TitleDialog";
import TagFilter from "@/components/TagFilter";
import { getKanbanBoardData, updateKanbanBoardTitle } from "@/lib/api/kanbanBoards";
import {
  addTagToKanbanCard,
  archiveKanbanCard,
  createKanbanCard,
  deleteKanbanCard,
  getKanbanCards,
  moveKanbanCard,
  removeTagFromKanbanCard,
  updateKanbanCardDeadline,
  updateKanbanCardDescription,
  updateKanbanCardPriority,
  updateKanbanCardTitle,
} from "@/lib/api/kanbanCards";
import {
  createKanbanColumn,
  deleteKanbanColumn,
  updateKanbanColumnPosition,
  updateKanbanColumnTitle,
  updateKanbanColumnWipLimit,
} from "@/lib/api/kanbanColumns";
import { MAX_COLUMNS, byPosition, positionAfterDrag } from "@/lib/kanban";
import { matchesTagFilter } from "@/lib/tagFilter";
import type { KanbanBoard, KanbanCard, KanbanCardPriority, KanbanColumn } from "@/lib/types";

const COLUMN_GAP = 12;
const SIDE_PADDING = 16;

// Which dialog or form is open on top of the board. Only one can be open at a time.
type OpenDialog =
  | { type: "renameBoard" }
  | { type: "editColumn"; columnId: number }
  | { type: "addColumn" }
  | { type: "addCard"; columnId: number }
  | { type: "card"; cardId: number }
  | { type: "archive" }
  | null;

type FetchBoardResult =
  | { ok: true; board: KanbanBoard; columns: KanbanColumn[]; cards: KanbanCard[] }
  | { ok: false; message: string };

// Loads the board with its columns and its cards at the same time.
// The board is not shown without its cards, an empty-looking board would be misleading.
async function fetchBoard(kanbanBoardId: number): Promise<FetchBoardResult> {
  const [boardResult, cardsResult] = await Promise.all([getKanbanBoardData(kanbanBoardId), getKanbanCards(kanbanBoardId)]);
  if (!boardResult.ok) return boardResult;
  if (!cardsResult.ok) return cardsResult;
  return { ok: true, board: boardResult.board, columns: boardResult.columns, cards: cardsResult.cards };
}

export default function KanbanBoardScreen() {
  // The title is passed by the list of boards, so the header shows it while the board is still loading.
  const params = useLocalSearchParams<{ kanbanId: string; title?: string }>();
  const kanbanBoardId = Number(params.kanbanId);

  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  // A column takes most of the screen, the edge of the next column stays visible so it is clear the board scrolls sideways.
  const columnWidth = Math.min(screenWidth - 2 * SIDE_PADDING - 32, 360);
  // The sortable row of columns needs a fixed row height, so the height left for the board is measured first.
  const [boardHeight, setBoardHeight] = useState(0);
  const columnHeight = Math.max(boardHeight - insets.bottom - 16, 0);
  // The columns grid scrolls the board sideways when a dragged column gets close to the screen edge.
  const boardScrollRef = useAnimatedRef<Animated.ScrollView>();

  const [boardTitle, setBoardTitle] = useState(params.title ?? "");
  // Both lists are always kept sorted by position.
  const [columns, setColumns] = useState<KanbanColumn[]>([]);
  // All cards of the board in one list; each card knows its column.
  const [cards, setCards] = useState<KanbanCard[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  // Shown when saving a new order after a drag failed.
  const [orderError, setOrderError] = useState<string | null>(null);
  // The column that is being deleted right now, its header shows a spinner meanwhile.
  const [deletingColumnId, setDeletingColumnId] = useState<number | null>(null);
  // Tags chosen in the tag filter. Empty means all cards are shown.
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  // Cards hidden by the tag filter stay in `cards`, so their columns and positions are kept and they
  // come back unchanged when the filter is cleared. Only the visible cards are given to the columns.
  // A dragged card gets a position between its visible neighbours, which keeps the order of the
  // visible cards; hidden cards between them may end up on either side of it.
  const visibleCards: KanbanCard[] = [];
  for (const card of cards) {
    if (matchesTagFilter(card.tags, selectedTagIds)) {
      visibleCards.push(card);
    }
  }

  // The visible cards of one column, in their order.
  function visibleCardsOfColumn(columnId: number): KanbanCard[] {
    const columnCards: KanbanCard[] = [];
    for (const card of visibleCards) {
      if (card.kanbanColumnId === columnId) {
        columnCards.push(card);
      }
    }
    return columnCards;
  }

  // How many cards of one column the tag filter hides.
  function hiddenCardCount(columnId: number): number {
    let count = 0;
    for (const card of cards) {
      if (card.kanbanColumnId === columnId && !matchesTagFilter(card.tags, selectedTagIds)) {
        count = count + 1;
      }
    }
    return count;
  }

  function showBoard(result: FetchBoardResult) {
    if (!result.ok) {
      setError(result.message);
      return;
    }

    setBoardTitle(result.board.title);
    setColumns([...result.columns].sort(byPosition));
    setCards([...result.cards].sort(byPosition));
    setError(null);
  }

  async function loadBoard() {
    showBoard(await fetchBoard(kanbanBoardId));
  }

  useEffect(() => {
    // Set when the screen closes before the answer arrives, then the answer is ignored.
    let cancelled = false;

    fetchBoard(kanbanBoardId).then((result) => {
      if (cancelled) return;
      showBoard(result);
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [kanbanBoardId]);

  async function handleRefresh() {
    setIsRefreshing(true);
    await loadBoard();
    setIsRefreshing(false);
  }

  async function handleRetry() {
    setIsLoading(true);
    await loadBoard();
    setIsLoading(false);
  }

  function closeDialog() {
    setOpenDialog(null);
  }

  // Replaces a card with the version the backend answered with.
  // The position is kept, so a card dragged while another request for it was running does not jump back.
  function replaceCard(saved: KanbanCard) {
    setCards((current) => current.map((card) => (card.id === saved.id ? { ...saved, position: card.position } : card)));
  }

  // Called when a dragged column is dropped. data is the list of columns in their new order.
  function handleColumnDragEnd({ fromIndex, toIndex, data }: SortableGridDragEndParams<KanbanColumn>) {
    if (fromIndex === toIndex) return;

    const dragged = data[toIndex];
    const newPosition = positionAfterDrag(data, toIndex);
    const moved = data.map((column) => (column.id === dragged.id ? { ...column, position: newPosition } : column));

    // Show the new order right away and save it in the background.
    setColumns(moved);
    setOrderError(null);
    saveColumnPosition(dragged.id, dragged.position, newPosition);
  }

  async function saveColumnPosition(columnId: number, oldPosition: string, newPosition: string) {
    const result = await updateKanbanColumnPosition(columnId, newPosition);
    if (result.ok) return;

    setOrderError(`${result.message} The column was moved back to its previous place.`);
    // Move the column back, unless it has been dragged again while this request was running.
    setColumns((current) =>
      current
        .map((column) =>
          column.id === columnId && column.position === newPosition ? { ...column, position: oldPosition } : column,
        )
        .sort(byPosition),
    );
  }

  // Called when a dragged card is dropped. data is the list of cards of one column in their new order.
  function handleCardDragEnd({ fromIndex, toIndex, data }: SortableGridDragEndParams<KanbanCard>) {
    if (fromIndex === toIndex) return;

    const dragged = data[toIndex];
    const newPosition = positionAfterDrag(data, toIndex);

    // Cards of all columns are kept in one sorted list. Only the dragged card changes, sorting again
    // puts it at its new place in its column and leaves the other columns as they were.
    setCards((current) =>
      current.map((card) => (card.id === dragged.id ? { ...card, position: newPosition } : card)).sort(byPosition),
    );
    setOrderError(null);
    saveCardPosition(dragged.id, dragged.kanbanColumnId, dragged.position, newPosition);
  }

  async function saveCardPosition(cardId: number, columnId: number, oldPosition: string, newPosition: string) {
    // The card stays in its column, only its position changes.
    const result = await moveKanbanCard(cardId, columnId, newPosition);
    if (result.ok) return;

    setOrderError(`${result.message} The card was moved back to its previous place.`);
    setCards((current) =>
      current
        .map((card) => (card.id === cardId && card.position === newPosition ? { ...card, position: oldPosition } : card))
        .sort(byPosition),
    );
  }

  // The dialog handlers below return an error message, or null when the change was saved.

  async function renameBoard(title: string): Promise<string | null> {
    const result = await updateKanbanBoardTitle(kanbanBoardId, title);
    if (!result.ok) return result.message;

    setBoardTitle(result.title);
    return null;
  }

  // The backend has one endpoint for the title and one for the WIP limit, only the changed ones are called.
  // Only the changed field is copied from the answer, so a position changed by a drag in the meantime is kept.
  async function editColumn(column: KanbanColumn, title: string, wipLimit: number | null): Promise<string | null> {
    if (title !== column.title) {
      const titleResult = await updateKanbanColumnTitle(column.id, title);
      if (!titleResult.ok) {
        return titleResult.message;
      }
      setColumns((current) => current.map((c) => (c.id === column.id ? { ...c, title: titleResult.column.title } : c)));
    }

    if (wipLimit !== column.wipLimit) {
      const wipResult = await updateKanbanColumnWipLimit(column.id, wipLimit);
      if (!wipResult.ok) {
        return wipResult.message;
      }
      setColumns((current) => current.map((c) => (c.id === column.id ? { ...c, wipLimit: wipResult.column.wipLimit } : c)));
    }

    return null;
  }

  // The same native dialog as when deleting a card. It says how many cards are deleted together with the column.
  function confirmDeleteColumn(column: KanbanColumn) {
    let cardCount = 0;
    for (const card of cards) {
      if (card.kanbanColumnId === column.id) {
        cardCount = cardCount + 1;
      }
    }

    let cardsText: string;
    if (cardCount === 0) {
      cardsText = "The column has no cards.";
    } else if (cardCount === 1) {
      cardsText = "Its 1 card will be deleted too.";
    } else {
      cardsText = `All of its ${cardCount} cards will be deleted too.`;
    }

    Alert.alert("Delete column", `Delete the column "${column.title}"? ${cardsText} This cannot be undone.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteColumn(column.id) },
    ]);
  }

  // The column and its cards are removed from the board only after the backend deleted them.
  async function deleteColumn(columnId: number) {
    // Only one column is deleted at a time.
    if (deletingColumnId !== null) {
      return;
    }

    setDeletingColumnId(columnId);
    const result = await deleteKanbanColumn(columnId);
    setDeletingColumnId(null);

    if (!result.ok) {
      // The column header has no room for a message, so the error is shown in a dialog.
      Alert.alert("Could not delete the column", result.message);
      return;
    }

    setColumns((current) => {
      const remainingColumns: KanbanColumn[] = [];
      for (const column of current) {
        if (column.id !== columnId) {
          remainingColumns.push(column);
        }
      }
      return remainingColumns;
    });
    // The backend deleted the column's cards too.
    setCards((current) => {
      const remainingCards: KanbanCard[] = [];
      for (const card of current) {
        if (card.kanbanColumnId !== columnId) {
          remainingCards.push(card);
        }
      }
      return remainingCards;
    });
  }

  async function addColumn(title: string, wipLimit: number | null): Promise<string | null> {
    // New columns go to the right end, so their key is placed after the current last column.
    const position = generateKeyBetween(columns.at(-1)?.position ?? null, null);

    const result = await createKanbanColumn(kanbanBoardId, title, wipLimit, position);
    if (!result.ok) return result.message;

    setColumns((current) => [...current, result.column].sort(byPosition));
    return null;
  }

  async function addCard(columnId: number, values: NewCardValues): Promise<string | null> {
    // New cards go to the bottom of the column, so their key is placed after the current last card.
    const columnCards = cards.filter((card) => card.kanbanColumnId === columnId);
    const position = generateKeyBetween(columnCards.at(-1)?.position ?? null, null);

    const result = await createKanbanCard({ ...values, kanbanColumnId: columnId, position });
    if (!result.ok) return result.message;

    setCards((current) => [...current, result.card].sort(byPosition));
    return null;
  }

  // The backend has one endpoint for the title and one for the description, only the changed ones are called.
  async function saveCardText(card: KanbanCard, title: string, description: string | null): Promise<string | null> {
    if (title !== card.title) {
      const result = await updateKanbanCardTitle(card.id, title);
      if (!result.ok) return result.message;
      replaceCard(result.card);
    }

    if (description !== card.description) {
      const result = await updateKanbanCardDescription(card.id, description);
      if (!result.ok) return result.message;
      replaceCard(result.card);
    }

    return null;
  }

  async function changeCardPriority(cardId: number, priority: KanbanCardPriority | null): Promise<string | null> {
    const result = await updateKanbanCardPriority(cardId, priority);
    if (!result.ok) return result.message;

    replaceCard(result.card);
    return null;
  }

  // deadline is e.g. "2026-11-05T18:00:00", null removes it.
  async function changeCardDeadline(cardId: number, deadline: string | null): Promise<string | null> {
    const result = await updateKanbanCardDeadline(cardId, deadline);
    if (!result.ok) {
      return result.message;
    }

    replaceCard(result.card);
    return null;
  }

  async function addCardTag(cardId: number, tagId: number): Promise<string | null> {
    const result = await addTagToKanbanCard(cardId, tagId);
    if (!result.ok) return result.message;

    replaceCard(result.card);
    return null;
  }

  async function removeCardTag(cardId: number, tagId: number): Promise<string | null> {
    const result = await removeTagFromKanbanCard(cardId, tagId);
    if (!result.ok) return result.message;

    replaceCard(result.card);
    return null;
  }

  async function moveCardToColumn(card: KanbanCard, columnId: number): Promise<string | null> {
    // The card goes to the bottom of the other column, so its key is placed after the last card there.
    const targetCards = cards.filter((c) => c.kanbanColumnId === columnId);
    const position = generateKeyBetween(targetCards.at(-1)?.position ?? null, null);

    const result = await moveKanbanCard(card.id, columnId, position);
    if (!result.ok) return result.message;

    // Unlike replaceCard, the column and position from the answer are taken, they are what changed.
    setCards((current) => current.map((c) => (c.id === result.card.id ? result.card : c)).sort(byPosition));
    return null;
  }

  // The card is removed from the board only after the backend deleted it, a deleted card cannot be put back.
  async function deleteCard(cardId: number): Promise<string | null> {
    const result = await deleteKanbanCard(cardId);
    if (!result.ok) {
      return result.message;
    }

    setCards((current) => {
      const remainingCards: KanbanCard[] = [];
      for (const card of current) {
        if (card.id !== cardId) {
          remainingCards.push(card);
        }
      }
      return remainingCards;
    });
    // Closes the details, they would otherwise show a card that no longer exists.
    closeDialog();
    return null;
  }

  // An archived card is not in any column, so it leaves the board like a deleted card.
  // It is removed only after the backend archived it, like when deleting.
  async function archiveCard(cardId: number): Promise<string | null> {
    const result = await archiveKanbanCard(cardId);
    if (!result.ok) {
      return result.message;
    }

    setCards((current) => {
      const remainingCards: KanbanCard[] = [];
      for (const card of current) {
        if (card.id !== cardId) {
          remainingCards.push(card);
        }
      }
      return remainingCards;
    });
    closeDialog();
    return null;
  }

  // Called by the archive after the backend put a card back into a column.
  function handleCardRestored(card: KanbanCard) {
    setCards((current) => [...current, card].sort(byPosition));
  }

  function renderDialog() {
    if (openDialog === null) return null;

    switch (openDialog.type) {
      case "renameBoard":
        return <TitleDialog heading="Rename board" initialTitle={boardTitle} onSave={renameBoard} onClose={closeDialog} />;

      case "editColumn": {
        const column = columns.find((c) => c.id === openDialog.columnId);
        if (!column) return null;
        return (
          <KanbanColumnDialog
            column={column}
            onSave={(title, wipLimit) => editColumn(column, title, wipLimit)}
            onClose={closeDialog}
          />
        );
      }

      case "addColumn":
        return <KanbanColumnDialog column={null} onSave={addColumn} onClose={closeDialog} />;

      case "addCard": {
        const column = columns.find((c) => c.id === openDialog.columnId);
        if (!column) return null;
        return (
          <AddKanbanCardForm
            columnTitle={column.title}
            onAdd={(values) => addCard(column.id, values)}
            onClose={closeDialog}
          />
        );
      }

      case "card": {
        // Looked up by id on every render, so the details always show the current card (e.g. after a tag was added).
        const card = cards.find((c) => c.id === openDialog.cardId);
        if (!card) return null;
        return (
          <KanbanCardDetails
            card={card}
            columns={columns}
            onSave={(title, description) => saveCardText(card, title, description)}
            onChangeDeadline={(deadline) => changeCardDeadline(card.id, deadline)}
            onChangePriority={(priority) => changeCardPriority(card.id, priority)}
            onAddTag={(tagId) => addCardTag(card.id, tagId)}
            onRemoveTag={(tagId) => removeCardTag(card.id, tagId)}
            onMove={(columnId) => moveCardToColumn(card, columnId)}
            onArchive={() => archiveCard(card.id)}
            onDelete={() => deleteCard(card.id)}
            onClose={closeDialog}
          />
        );
      }

      case "archive":
        return (
          <KanbanArchiveDialog
            kanbanBoardId={kanbanBoardId}
            columns={columns}
            cards={cards}
            onRestored={handleCardRestored}
            onClose={closeDialog}
          />
        );
    }
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ title: boardTitle || "Kanban board" }} />

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color="#C2652A" />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.heading}>Could not load the board</Text>
          <Text style={styles.message}>{error}</Text>
          <Pressable style={styles.button} onPress={handleRetry}>
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.boardHeader}>
            <Text style={styles.boardTitle}>{boardTitle}</Text>
            <Pressable style={styles.smallButton} onPress={() => setOpenDialog({ type: "archive" })}>
              <Text style={styles.smallButtonText}>Archive</Text>
            </Pressable>
            <Pressable style={styles.smallButton} onPress={() => setOpenDialog({ type: "renameBoard" })}>
              <Text style={styles.smallButtonText}>Rename</Text>
            </Pressable>
          </View>

          <View style={styles.filterRow}>
            <TagFilter
              selectedTagIds={selectedTagIds}
              onChange={setSelectedTagIds}
              shownCount={visibleCards.length}
              totalCount={cards.length}
              itemName="cards"
            />
          </View>

          {columns.length === 0 && (
            <Text style={[styles.message, styles.emptyBoard]}>This board has no columns yet. Add the first one.</Text>
          )}

          {orderError && <Text style={styles.orderError}>{orderError}</Text>}

          {/* The columns sit side by side, swiping left and right stops at the start of a column.
              Holding the handle in a column header drags the column, holding a card drags the card. */}
          <Animated.ScrollView
            ref={boardScrollRef}
            horizontal
            style={styles.board}
            contentContainerStyle={[styles.boardContent, { paddingBottom: insets.bottom + 16 }]}
            snapToInterval={columnWidth + COLUMN_GAP}
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            onLayout={(event) => setBoardHeight(event.nativeEvent.layout.height)}
          >
            {columnHeight > 0 && (
              <Sortable.Grid
                rows={1}
                rowHeight={columnHeight}
                columnGap={COLUMN_GAP}
                data={columns}
                keyExtractor={(column) => String(column.id)}
                scrollableRef={boardScrollRef}
                autoScrollDirection="horizontal"
                customHandle
                overDrag="none"
                activeItemScale={1.02}
                onDragEnd={handleColumnDragEnd}
                renderItem={({ item: column }) => (
                  <KanbanColumnView
                    column={column}
                    cards={visibleCardsOfColumn(column.id)}
                    hiddenCardCount={hiddenCardCount(column.id)}
                    width={columnWidth}
                    height={columnHeight}
                    isRefreshing={isRefreshing}
                    onRefresh={handleRefresh}
                    onEdit={() => setOpenDialog({ type: "editColumn", columnId: column.id })}
                    onDelete={() => confirmDeleteColumn(column)}
                    isDeleting={deletingColumnId === column.id}
                    onAddCard={() => setOpenDialog({ type: "addCard", columnId: column.id })}
                    onOpenCard={(cardId) => setOpenDialog({ type: "card", cardId })}
                    onCardDragEnd={handleCardDragEnd}
                  />
                )}
              />
            )}

            <View style={[styles.addColumn, { width: columnWidth }]}>
              {columns.length >= MAX_COLUMNS ? (
                <Text style={styles.addColumnHint}>A board can have at most {MAX_COLUMNS} columns.</Text>
              ) : (
                <Pressable style={styles.button} onPress={() => setOpenDialog({ type: "addColumn" })}>
                  <Text style={styles.buttonText}>+ Add column</Text>
                </Pressable>
              )}
            </View>
          </Animated.ScrollView>
        </>
      )}

      {/* Dialogs are mounted only while open, so they always start with the values they were opened for. */}
      {renderDialog()}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FBF7F2",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 12,
  },
  heading: {
    fontSize: 22,
    fontWeight: "700",
    color: "#3D2E22",
    textAlign: "center",
  },
  message: {
    fontSize: 16,
    color: "#7A6A5C",
    textAlign: "center",
  },
  boardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: SIDE_PADDING,
    paddingTop: 16,
    paddingBottom: 12,
  },
  boardTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: "700",
    color: "#3D2E22",
  },
  smallButton: {
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#F3E4D6",
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  smallButtonText: {
    fontSize: 14,
    color: "#3D2E22",
  },
  filterRow: {
    paddingHorizontal: SIDE_PADDING,
    paddingBottom: 12,
  },
  emptyBoard: {
    paddingHorizontal: SIDE_PADDING,
    paddingBottom: 12,
    textAlign: "left",
  },
  orderError: {
    paddingHorizontal: SIDE_PADDING,
    paddingBottom: 12,
    fontSize: 14,
    color: "#B3261E",
  },
  board: {
    flex: 1,
  },
  boardContent: {
    paddingHorizontal: SIDE_PADDING,
    gap: COLUMN_GAP,
  },
  addColumn: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#E8D5C4",
    borderRadius: 10,
    backgroundColor: "#F6EDE3",
    padding: 12,
  },
  addColumnHint: {
    fontSize: 14,
    color: "#7A6A5C",
  },
  button: {
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "#C2652A",
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
