import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import Animated, { useAnimatedRef } from "react-native-reanimated";
import Sortable, { type SortableGridDragEndParams } from "react-native-sortables";
import KanbanCardView from "@/components/kanban/KanbanCardView";
import type { KanbanCard, KanbanColumn } from "@/lib/types";

type Props = {
  column: KanbanColumn;
  // The cards of this column that match the tag filter, sorted by position.
  cards: KanbanCard[];
  // How many cards of this column the tag filter hides. They still count towards the WIP limit.
  hiddenCardCount: number;
  width: number;
  height: number;
  isRefreshing: boolean;
  onRefresh: () => void;
  // Opens the dialog that edits the title and the WIP limit of the column.
  onEdit: () => void;
  // Asks for confirmation and deletes the column, the screen does both.
  onDelete: () => void;
  // True while the column is being deleted, then a spinner is shown instead of "Delete".
  isDeleting: boolean;
  onAddCard: () => void;
  onOpenCard: (cardId: number) => void;
  // Called when a card was dropped at a new place in this column.
  onCardDragEnd: (params: SortableGridDragEndParams<KanbanCard>) => void;
};

// One column of the board: its title, the number of cards (and the WIP limit), the cards and an "Add card" button.
// It must be rendered inside the board's Sortable.Grid, the handle in the header drags the whole column.
export default function KanbanColumnView({
  column,
  cards,
  hiddenCardCount,
  width,
  height,
  isRefreshing,
  onRefresh,
  onEdit,
  onDelete,
  isDeleting,
  onAddCard,
  onOpenCard,
  onCardDragEnd,
}: Props) {
  // The cards grid scrolls this view when a dragged card gets close to its top or bottom edge.
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  // Going over the WIP limit is allowed, the column only shows the count in red then.
  // Hidden cards are still in the column, so they are counted too.
  const cardCount = cards.length + hiddenCardCount;
  const isOverLimit = column.wipLimit !== null && cardCount > column.wipLimit;

  // Shown under the cards: "No tasks" for an empty column, or how many cards the tag filter hides.
  let listFooter = null;
  if (cardCount === 0) {
    listFooter = <Text style={styles.empty}>No tasks</Text>;
  } else if (hiddenCardCount === 1) {
    listFooter = <Text style={styles.empty}>1 task hidden by the tag filter</Text>;
  } else if (hiddenCardCount > 1) {
    listFooter = <Text style={styles.empty}>{hiddenCardCount} tasks hidden by the tag filter</Text>;
  }

  let deleteContent;
  if (isDeleting) {
    deleteContent = <ActivityIndicator size="small" color="#B3261E" />;
  } else {
    deleteContent = <Text style={styles.deleteAction}>Delete</Text>;
  }

  return (
    <View style={[styles.column, { width, height }]}>
      <View style={styles.header}>
        {/* Holding the handle picks up the column, the rest of the header stays tappable. */}
        <Sortable.Handle>
          <View style={styles.handle} hitSlop={8}>
            <Text style={styles.handleIcon}>⠿</Text>
          </View>
        </Sortable.Handle>
        <Text style={styles.title}>{column.title}</Text>
        <Text style={[styles.count, isOverLimit && styles.countOverLimit]}>
          {column.wipLimit === null ? cardCount : `${cardCount} / ${column.wipLimit}`}
        </Text>
        <Pressable onPress={onEdit} disabled={isDeleting} hitSlop={8}>
          <Text style={styles.headerAction}>Edit</Text>
        </Pressable>
        <Pressable
          onPress={onDelete}
          disabled={isDeleting}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Delete column ${column.title}`}
        >
          {deleteContent}
        </Pressable>
      </View>

      {/* Each column scrolls on its own. Pulling down at the top reloads the whole board. */}
      <Animated.ScrollView
        ref={scrollRef}
        style={styles.cards}
        contentContainerStyle={styles.cardsContent}
        nestedScrollEnabled
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} colors={["#C2652A"]} />}
      >
        {/* Every column has its own grid, so a card can only be moved inside its column.
            overDrag="none" keeps the dragged card inside the column. */}
        <Sortable.Grid
          columns={1}
          rowGap={8}
          data={cards}
          keyExtractor={(card) => String(card.id)}
          scrollableRef={scrollRef}
          overDrag="none"
          activeItemScale={1.03}
          onDragEnd={onCardDragEnd}
          renderItem={({ item }) => <KanbanCardView card={item} onPress={() => onOpenCard(item.id)} />}
        />
        {listFooter}
      </Animated.ScrollView>

      <Pressable style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]} onPress={onAddCard}>
        <Text style={styles.addButtonText}>+ Add card</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 10,
    backgroundColor: "#F6EDE3",
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E8D5C4",
  },
  handle: {
    paddingHorizontal: 2,
  },
  handleIcon: {
    fontSize: 18,
    color: "#A8998B",
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: "#3D2E22",
  },
  count: {
    fontSize: 13,
    color: "#7A6A5C",
  },
  countOverLimit: {
    fontWeight: "700",
    color: "#B3261E",
  },
  headerAction: {
    fontSize: 14,
    color: "#C2652A",
  },
  deleteAction: {
    fontSize: 14,
    color: "#B3261E",
  },
  cards: {
    flex: 1,
  },
  cardsContent: {
    padding: 10,
    gap: 8,
  },
  empty: {
    fontSize: 14,
    color: "#A8998B",
  },
  addButton: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: "#E8D5C4",
  },
  addButtonPressed: {
    backgroundColor: "#F3E4D6",
  },
  addButtonText: {
    fontSize: 15,
    color: "#7A4A26",
  },
});
