import { useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { getTags } from "@/lib/api/tags";
import type { Tag } from "@/lib/types";

type Props = {
  // Ids of the chosen tags. An empty list means "all tags", nothing is filtered out.
  selectedTagIds: number[];
  onChange: (selectedTagIds: number[]) => void;
  // Used for the "Showing 3 of 10 cards" line next to the button.
  shownCount: number;
  totalCount: number;
  // Plural name of the filtered items, e.g. "cards" or "notes".
  itemName: string;
};

// A button that opens a list with a checkbox for every tag of the user. The filtering itself is done
// by the screen, this component only lets the user pick the tags.
export default function TagFilter({ selectedTagIds, onChange, shownCount, totalCount, itemName }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  // The tags from the last time the list was opened. Also used for the button label.
  const [tags, setTags] = useState<Tag[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The tags are loaded every time the list opens, because they can be changed on the Tags screen
  // while this screen stays open in the background.
  async function open() {
    setIsOpen(true);
    setIsLoading(true);
    setError(null);

    const result = await getTags();
    setIsLoading(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }

    setTags(result.tags);

    // A chosen tag may have been deleted in the meantime. It is dropped from the filter, otherwise it
    // would hide items while it cannot be seen or unchecked in the list.
    const remainingIds: number[] = [];
    for (const selectedId of selectedTagIds) {
      for (const tag of result.tags) {
        if (tag.id === selectedId) {
          remainingIds.push(selectedId);
        }
      }
    }
    if (remainingIds.length !== selectedTagIds.length) {
      onChange(remainingIds);
    }
  }

  function close() {
    setIsOpen(false);
  }

  function toggleTag(tagId: number) {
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

  function showAll() {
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

  let summary = null;
  if (selectedTagIds.length > 0) {
    summary = (
      <View style={styles.summary}>
        <Text style={styles.summaryText}>
          Showing {shownCount} of {totalCount} {itemName}
        </Text>
        <Pressable onPress={showAll} hitSlop={8}>
          <Text style={styles.link}>Show all</Text>
        </Pressable>
      </View>
    );
  }

  let listContent;
  if (isLoading) {
    listContent = <ActivityIndicator color="#C2652A" style={styles.loading} />;
  } else if (error !== null) {
    listContent = <Text style={styles.error}>{error}</Text>;
  } else if (tags.length === 0) {
    listContent = <Text style={styles.hint}>You have no tags yet. Create them on the Tags screen.</Text>;
  } else {
    listContent = (
      <ScrollView style={styles.list}>
        {tags.map(function (tag) {
          return (
            <CheckboxRow
              key={tag.id}
              label={tag.name}
              checked={selectedTagIds.includes(tag.id)}
              onPress={() => toggleTag(tag.id)}
            />
          );
        })}
      </ScrollView>
    );
  }

  // Hidden while loading: open() may still change the selection when the tags arrive, and it would
  // undo a tap on "All tags" made in the meantime.
  let allTagsRow = null;
  if (!isLoading) {
    allTagsRow = (
      <>
        <CheckboxRow label="All tags" checked={selectedTagIds.length === 0} onPress={showAll} />
        <View style={styles.divider} />
      </>
    );
  }

  let buttonStyle;
  if (selectedTagIds.length > 0) {
    buttonStyle = [styles.button, styles.buttonActive];
  } else {
    buttonStyle = styles.button;
  }

  return (
    <View style={styles.row}>
      <Pressable style={buttonStyle} onPress={open} accessibilityRole="button" accessibilityLabel="Filter by tags">
        <Text style={styles.buttonPrefix}>Tags:</Text>
        <Text style={styles.buttonLabel} numberOfLines={1}>
          {buttonLabel}
        </Text>
        <Text style={styles.buttonPrefix}>▾</Text>
      </Pressable>
      {summary}

      <Modal visible={isOpen} transparent animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          {/* Tapping next to the dialog closes it. */}
          <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close" />
          <View style={styles.dialog}>
            <Text style={styles.heading}>Filter by tags</Text>
            {allTagsRow}
            {listContent}
            <Text style={styles.hint}>Shows {itemName} with at least one of the selected tags.</Text>
            <Pressable style={styles.doneButton} onPress={close}>
              <Text style={styles.doneText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function CheckboxRow({ label, checked, onPress }: { label: string; checked: boolean; onPress: () => void }) {
  let boxStyle;
  let checkMark = null;
  if (checked) {
    boxStyle = [styles.checkbox, styles.checkboxChecked];
    checkMark = <Text style={styles.checkMark}>✓</Text>;
  } else {
    boxStyle = styles.checkbox;
  }

  return (
    <Pressable
      style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: checked }}
    >
      <View style={boxStyle}>{checkMark}</View>
      <Text style={styles.optionText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 10,
  },
  button: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: 220,
    borderWidth: 1,
    borderColor: "#E8D5C4",
    borderRadius: 8,
    backgroundColor: "#F3E4D6",
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  buttonActive: {
    borderColor: "#C2652A",
  },
  buttonPrefix: {
    fontSize: 14,
    color: "#7A6A5C",
  },
  buttonLabel: {
    flexShrink: 1,
    fontSize: 14,
    color: "#3D2E22",
  },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  summaryText: {
    fontSize: 13,
    color: "#7A6A5C",
  },
  link: {
    fontSize: 13,
    color: "#C2652A",
  },
  backdrop: {
    flex: 1,
    justifyContent: "center",
    padding: 24,
    backgroundColor: "rgba(61, 46, 34, 0.4)",
  },
  dialog: {
    maxHeight: "80%",
    borderRadius: 12,
    backgroundColor: "#FBF7F2",
    padding: 16,
    gap: 8,
  },
  heading: {
    fontSize: 18,
    fontWeight: "700",
    color: "#3D2E22",
    marginBottom: 4,
  },
  divider: {
    height: 1,
    backgroundColor: "#E8D5C4",
  },
  list: {
    flexGrow: 0,
  },
  loading: {
    paddingVertical: 16,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 6,
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  optionPressed: {
    backgroundColor: "#F3E4D6",
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    color: "#3D2E22",
  },
  checkbox: {
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#C2652A",
    borderRadius: 4,
  },
  checkboxChecked: {
    backgroundColor: "#C2652A",
  },
  checkMark: {
    fontSize: 14,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  hint: {
    fontSize: 13,
    color: "#7A6A5C",
  },
  error: {
    color: "#B3261E",
  },
  doneButton: {
    alignSelf: "flex-end",
    minWidth: 80,
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "#C2652A",
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginTop: 4,
  },
  doneText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
