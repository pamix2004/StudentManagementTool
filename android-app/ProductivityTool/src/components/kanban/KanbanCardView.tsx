import { StyleSheet, Text, View } from "react-native";
import Sortable from "react-native-sortables";
import { PRIORITY_BADGE, formatDeadline } from "@/lib/kanban";
import type { KanbanCard, KanbanCardPriority } from "@/lib/types";

// The coloured "Low" / "Medium" / "High" label of a card.
export function PriorityBadge({ priority }: { priority: KanbanCardPriority }) {
  const badge = PRIORITY_BADGE[priority];
  return (
    <Text style={[styles.badge, { color: badge.color, backgroundColor: badge.backgroundColor }]}>{badge.label}</Text>
  );
}

// A card in a column. The board shortens long titles and descriptions, tapping the card shows all of it.
// It must be rendered inside a Sortable.Grid: a short tap opens the card, holding it picks it up for dragging.
export default function KanbanCardView({ card, onPress }: { card: KanbanCard; onPress: () => void }) {
  return (
    <Sortable.Touchable style={styles.card} onTap={onPress}>
      <Text style={styles.title} numberOfLines={3}>
        {card.title}
      </Text>

      {card.description && (
        <Text style={styles.description} numberOfLines={2}>
          {card.description}
        </Text>
      )}

      {(card.priority || card.deadline) && (
        <View style={styles.row}>
          {card.priority && <PriorityBadge priority={card.priority} />}
          {card.deadline && <Text style={styles.deadline}>Due {formatDeadline(card.deadline)}</Text>}
        </View>
      )}

      {card.tags.length > 0 && (
        <View style={styles.row}>
          {card.tags.map((tag) => (
            <Text key={tag.id} style={styles.tag}>
              {tag.name}
            </Text>
          ))}
        </View>
      )}
    </Sortable.Touchable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    padding: 10,
    gap: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
    color: "#3D2E22",
  },
  description: {
    fontSize: 14,
    color: "#7A6A5C",
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
  },
  badge: {
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    fontSize: 12,
    fontWeight: "600",
    overflow: "hidden",
  },
  deadline: {
    fontSize: 12,
    color: "#7A6A5C",
  },
  tag: {
    borderRadius: 12,
    backgroundColor: "#F3E4D6",
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontSize: 12,
    color: "#7A4A26",
    overflow: "hidden",
  },
});
