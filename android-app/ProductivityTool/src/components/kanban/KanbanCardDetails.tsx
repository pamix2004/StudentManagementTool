import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formStyles as styles } from "@/components/calendarEventFormStyles";
import { getTags } from "@/lib/api/tags";
import { MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH, PRIORITIES, PRIORITY_BADGE, formatDeadline } from "@/lib/kanban";
import type { KanbanCard, KanbanCardPriority, KanbanColumn, Tag } from "@/lib/types";

type Props = {
  // The card being shown. The screen passes it again with new tags after onAddTag / onRemoveTag worked.
  card: KanbanCard;
  // All columns of the board, sorted by position. The card can be moved to any of them.
  columns: KanbanColumn[];
  // Saves the title and description and returns an error message, or null when they were saved.
  onSave: (title: string, description: string | null) => Promise<string | null>;
  // Saves a new priority (null removes it). Returns an error message, or null when it worked.
  onChangePriority: (priority: KanbanCardPriority | null) => Promise<string | null>;
  // Attach / detach one tag in the backend. Return an error message, or null when it worked.
  onAddTag: (tagId: number) => Promise<string | null>;
  onRemoveTag: (tagId: number) => Promise<string | null>;
  // Moves the card to the bottom of another column. Returns an error message, or null when it worked.
  onMove: (columnId: number) => Promise<string | null>;
  onClose: () => void;
};

// Opened by tapping a card. Shows the whole card and lets the user change its title, description, priority and tags.
// The deadline is set when the card is created, the backend has no endpoint to change it.
// Title and description are saved with the Save button, the priority, tags and the column are saved right away.
export default function KanbanCardDetails({
  card,
  columns,
  onSave,
  onChangePriority,
  onAddTag,
  onRemoveTag,
  onMove,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // All tags of the user, the ones not attached to the card yet are offered under "Add a tag".
  const [userTags, setUserTags] = useState<Tag[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState(true);
  const [userTagsError, setUserTagsError] = useState<string | null>(null);
  // True while a tag is being added or removed, so only one tag request runs at a time.
  const [isSavingTag, setIsSavingTag] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);
  // True while the card is being moved to another column.
  const [isMoving, setIsMoving] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);
  // True while a new priority is being saved.
  const [isSavingPriority, setIsSavingPriority] = useState(false);
  const [priorityError, setPriorityError] = useState<string | null>(null);

  const columnTitle = columns.find((column) => column.id === card.kanbanColumnId)?.title ?? null;

  // Loads the tags once when the details open, so tags created in the meantime are included.
  useEffect(() => {
    // Set when the details close before the answer arrives, then the answer is ignored.
    let cancelled = false;

    getTags().then((result) => {
      if (cancelled) return;

      if (result.ok) {
        setUserTags(result.tags);
      } else {
        setUserTagsError(result.message);
      }
      setIsLoadingTags(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const tagsToAdd = userTags.filter((userTag) => !card.tags.some((tag) => tag.id === userTag.id));

  async function changeTag(change: (tagId: number) => Promise<string | null>, tagId: number) {
    if (isSavingTag) return;

    setIsSavingTag(true);
    setTagError(null);
    setTagError(await change(tagId));
    setIsSavingTag(false);
  }

  async function changePriority(priority: KanbanCardPriority | null) {
    if (isSavingPriority || priority === card.priority) return;

    setIsSavingPriority(true);
    setPriorityError(null);
    setPriorityError(await onChangePriority(priority));
    setIsSavingPriority(false);
  }

  async function moveTo(columnId: number) {
    if (isMoving || columnId === card.kanbanColumnId) return;

    setIsMoving(true);
    setMoveError(null);
    setMoveError(await onMove(columnId));
    setIsMoving(false);
  }

  async function handleSave() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setError("The card needs a title.");
      return;
    }

    setError(null);
    setIsSaving(true);

    // An emptied description is allowed, it removes the description.
    const message = await onSave(trimmedTitle, description.trim() || null);
    if (message) {
      setError(message);
      setIsSaving(false);
      return;
    }

    onClose();
  }

  // Also called by the Android back button. Ignored while saving, so the result of the request is not lost.
  function handleClose() {
    if (!isSaving) {
      onClose();
    }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={handleClose}>
      {/* The modal covers the whole display, the insets keep the form away from the status and navigation bars. */}
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}
      >
        <View style={styles.header}>
          <Pressable onPress={handleClose} disabled={isSaving} hitSlop={8}>
            <Text style={styles.headerAction}>Cancel</Text>
          </Pressable>

          <Text style={styles.heading}>Card</Text>

          <Pressable onPress={handleSave} disabled={isSaving} hitSlop={8}>
            {isSaving ? (
              <ActivityIndicator color="#C2652A" />
            ) : (
              <Text style={[styles.headerAction, styles.headerActionPrimary]}>Save</Text>
            )}
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <View style={[styles.chips, { alignItems: "center" }]}>
            {columnTitle && <Text style={styles.timeLabel}>In {columnTitle}</Text>}
            {card.deadline && <Text style={styles.timeLabel}>Due {formatDeadline(card.deadline)}</Text>}
          </View>

          {error && <Text style={styles.error}>{error}</Text>}

          <TextInput
            style={styles.input}
            placeholder="Title"
            placeholderTextColor="#A8998B"
            value={title}
            onChangeText={setTitle}
            maxLength={MAX_TITLE_LENGTH}
            editable={!isSaving}
          />
          <TextInput
            style={[styles.input, styles.descriptionInput]}
            placeholder="Add a description..."
            placeholderTextColor="#A8998B"
            value={description}
            onChangeText={setDescription}
            maxLength={MAX_DESCRIPTION_LENGTH}
            editable={!isSaving}
            multiline
            textAlignVertical="top"
          />

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Priority <Text style={styles.sectionHint}>(saved right away)</Text>
            </Text>

            <View style={styles.chips}>
              {[null, ...PRIORITIES].map((value) => {
                const isSelected = value === card.priority;
                return (
                  <Pressable
                    key={value ?? "none"}
                    style={[styles.chip, isSelected && styles.chipSelected, isSavingPriority && !isSelected && styles.disabled]}
                    onPress={() => changePriority(value)}
                    disabled={isSavingPriority || isSelected}
                    // Tells screen readers which priority is currently picked.
                    accessibilityRole="radio"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipSelectedText]}>
                      {value ? PRIORITY_BADGE[value].label : "None"}
                    </Text>
                  </Pressable>
                );
              })}
              {isSavingPriority && <ActivityIndicator color="#C2652A" />}
            </View>

            {priorityError && <Text style={styles.error}>{priorityError}</Text>}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Column <Text style={styles.sectionHint}>(the card is moved right away, to the bottom of the column)</Text>
            </Text>

            <View style={styles.chips}>
              {columns.map((column) => {
                const isCurrent = column.id === card.kanbanColumnId;
                return (
                  <Pressable
                    key={column.id}
                    style={[styles.chip, isCurrent && styles.chipSelected, isMoving && !isCurrent && styles.disabled]}
                    onPress={() => moveTo(column.id)}
                    disabled={isMoving || isCurrent}
                    accessibilityLabel={isCurrent ? `In column ${column.title}` : `Move to column ${column.title}`}
                    accessibilityState={{ selected: isCurrent }}
                  >
                    <Text style={[styles.chipText, isCurrent && styles.chipSelectedText]}>{column.title}</Text>
                  </Pressable>
                );
              })}
              {isMoving && <ActivityIndicator color="#C2652A" />}
            </View>

            {moveError && <Text style={styles.error}>{moveError}</Text>}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>
              Tags <Text style={styles.sectionHint}>(changes are saved right away)</Text>
            </Text>

            {card.tags.length === 0 ? (
              <Text style={styles.message}>No tags.</Text>
            ) : (
              <View style={styles.chips}>
                {card.tags.map((tag) => (
                  <Pressable
                    key={tag.id}
                    style={[styles.chip, isSavingTag && styles.disabled]}
                    onPress={() => changeTag(onRemoveTag, tag.id)}
                    disabled={isSavingTag}
                    accessibilityLabel={`Remove tag ${tag.name}`}
                  >
                    <Text style={styles.chipText}>{tag.name}</Text>
                    <Text style={styles.chipRemove}>×</Text>
                  </Pressable>
                ))}
              </View>
            )}

            {tagError && <Text style={styles.error}>{tagError}</Text>}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Add a tag</Text>

            {isLoadingTags ? (
              <Text style={styles.message}>Loading tags...</Text>
            ) : userTagsError ? (
              <Text style={styles.error}>{userTagsError}</Text>
            ) : userTags.length === 0 ? (
              <Text style={styles.message}>You have no tags yet.</Text>
            ) : tagsToAdd.length === 0 ? (
              <Text style={styles.message}>All your tags are already added.</Text>
            ) : (
              <View style={styles.chips}>
                {tagsToAdd.map((tag) => (
                  <Pressable
                    key={tag.id}
                    style={[styles.chip, styles.chipAdd, isSavingTag && styles.disabled]}
                    onPress={() => changeTag(onAddTag, tag.id)}
                    disabled={isSavingTag}
                    accessibilityLabel={`Add tag ${tag.name}`}
                  >
                    <Text style={styles.chipText}>+ {tag.name}</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}
