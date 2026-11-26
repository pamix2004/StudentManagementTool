import { Stack } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AddCalendarEventForm from "@/components/AddCalendarEventForm";
import EditCalendarEventForm from "@/components/EditCalendarEventForm";
import FullCalendarView from "@/components/FullCalendarView";
import TagFilter from "@/components/TagFilter";
import {
  addTagToCalendarEvent,
  createCalendarEvent,
  deleteCalendarEvent,
  getCalendarEvents,
  removeTagFromCalendarEvent,
  updateCalendarEventDetails,
  updateCalendarEventTime,
  type SaveCalendarEventResult,
} from "@/lib/api/calendar";
import { formatTimeRange } from "@/lib/calendarDates";
import { matchesTagFilter } from "@/lib/tagFilter";
import type { CalendarEvent } from "@/lib/types";

// A time range on the calendar. Both ends are local date-times, e.g. "2026-11-02T10:00:00".
type TimeRange = { start: string; end: string };
// The slot the user picked for a new event.
type Selection = TimeRange & { allDay: boolean };

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();

  // Events of the days the user is currently looking at (one day, 3 days or a week).
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Counts requests, so an older answer that arrives late (the user tapped "next" quickly) is ignored.
  const latestRequest = useRef(0);
  // The range shown by the calendar, kept so the Refresh button can load it again.
  const visibleRange = useRef<TimeRange | null>(null);

  // While set, the "New event" form is open.
  const [selection, setSelection] = useState<Selection | null>(null);
  // While set, the "Edit event" form is open. Only the id is kept, so the form always gets
  // the current version of the event from the list (e.g. after a tag was added).
  const [editedEventId, setEditedEventId] = useState<number | null>(null);
  const editedEvent = events.find((event) => event.id === editedEventId) ?? null;
  // Tags chosen in the tag filter. Empty means all events are shown.
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  // The calendar only gets the events that match the tag filter. Hidden events stay in `events`, so
  // they come back when the filter changes. FullCalendarView only rebuilds its events when the content
  // of the list changes, so a new array on every render is fine here.
  const visibleEvents: CalendarEvent[] = [];
  for (const event of events) {
    if (matchesTagFilter(event.tags, selectedTagIds)) {
      visibleEvents.push(event);
    }
  }

  async function loadEvents(range: TimeRange) {
    const requestId = ++latestRequest.current;
    setIsLoading(true);
    setError(null);

    const result = await getCalendarEvents(range.start, range.end);
    if (requestId !== latestRequest.current) return;

    if (result.ok) {
      setEvents(result.events);
    } else {
      setError(result.message);
    }
    setIsLoading(false);
  }

  // Called by the calendar on its first render and whenever other days are shown,
  // so only the events the user can see are loaded.
  async function handleRangeChange(start: string, end: string) {
    visibleRange.current = { start, end };
    await loadEvents({ start, end });
  }

  function handleRefresh() {
    if (visibleRange.current) {
      loadEvents(visibleRange.current);
    }
  }

  async function handleSelect(start: string, end: string, allDay: boolean) {
    setSelection({ start, end, allDay });
  }

  async function handleEventPress(eventId: number) {
    setEditedEventId(eventId);
  }

  function replaceEvent(saved: CalendarEvent) {
    setEvents((current) => current.map((event) => (event.id === saved.id ? saved : event)));
  }

  // Called by the "New event" form. Returns an error message, or null when the event was saved.
  async function handleAdd(title: string, description: string, tagIds: number[]): Promise<string | null> {
    if (selection === null) return null;

    const result = await createCalendarEvent(
      title,
      description,
      selection.start,
      selection.end,
      selection.allDay,
      tagIds,
    );
    if (!result.ok) {
      return result.message;
    }

    // The saved event comes back with the id from the database, so it can be dragged right away.
    setEvents((current) => [...current, result.event]);
    return null;
  }

  // Called by the "Edit event" form. Returns an error message, or null when the changes were saved.
  async function handleSave(title: string, description: string): Promise<string | null> {
    if (editedEventId === null) return null;
    return applySavedEvent(await updateCalendarEventDetails(editedEventId, title, description));
  }

  async function handleAddTag(tagId: number): Promise<string | null> {
    if (editedEventId === null) return null;
    return applySavedEvent(await addTagToCalendarEvent(editedEventId, tagId));
  }

  async function handleRemoveTag(tagId: number): Promise<string | null> {
    if (editedEventId === null) return null;
    return applySavedEvent(await removeTagFromCalendarEvent(editedEventId, tagId));
  }

  // Called by the "Edit event" form after the user confirmed. Returns an error message, or null when the event was deleted.
  async function handleDelete(): Promise<string | null> {
    if (editedEventId === null) return null;
    const deletedId = editedEventId;

    const result = await deleteCalendarEvent(deletedId);
    if (!result.ok) {
      return result.message;
    }

    setEvents((current) => {
      const remainingEvents: CalendarEvent[] = [];
      for (const event of current) {
        if (event.id !== deletedId) {
          remainingEvents.push(event);
        }
      }
      return remainingEvents;
    });
    // Closes the form, it would otherwise show an event that no longer exists.
    setEditedEventId(null);
    return null;
  }

  // The saved event comes back from the backend, so the calendar shows exactly what was stored.
  function applySavedEvent(result: SaveCalendarEventResult): string | null {
    if (!result.ok) {
      return result.message;
    }
    replaceEvent(result.event);
    return null;
  }

  // Called by the calendar after an event was dragged to another time or resized.
  // Returns false when saving failed, then the calendar moves the event back.
  async function handleEventTimeChange(eventId: number, start: string, end: string, allDay: boolean): Promise<boolean> {
    setError(null);

    const result = await updateCalendarEventTime(eventId, start, end, allDay);
    if (!result.ok) {
      setError(result.message);
      return false;
    }

    // Without this the calendar would move the event back the next time the list changes.
    replaceEvent(result.event);
    return true;
  }

  return (
    <View style={[styles.screen, { paddingBottom: insets.bottom }]}>
      <Stack.Screen
        options={{
          title: "Calendar",
          headerRight: () =>
            isLoading ? (
              <ActivityIndicator color="#C2652A" />
            ) : (
              <Pressable onPress={handleRefresh} hitSlop={8}>
                <Text style={styles.headerAction}>Refresh</Text>
              </Pressable>
            ),
        }}
      />

      <Text style={styles.hint}>
        Tap an empty slot to add an event, or hold and drag to pick a longer time. Tap an event to edit it. Hold an
        event to move it, then drag the dot on its bottom edge to resize it.
      </Text>

      <View style={styles.filterRow}>
        <TagFilter
          selectedTagIds={selectedTagIds}
          onChange={setSelectedTagIds}
          shownCount={visibleEvents.length}
          totalCount={events.length}
          itemName="events in this view"
        />
      </View>

      {error && <Text style={styles.error}>{error}</Text>}

      <View style={styles.calendar}>
        <FullCalendarView
          events={visibleEvents}
          onRangeChange={handleRangeChange}
          onSelect={handleSelect}
          onEventPress={handleEventPress}
          onEventTimeChange={handleEventTimeChange}
          dom={{ style: styles.calendar }}
        />
      </View>

      {/* Mounted only while open, so each form starts with the values it was opened for. */}
      {selection && (
        <AddCalendarEventForm
          timeLabel={formatTimeRange(selection.start, selection.end, selection.allDay)}
          onAdd={handleAdd}
          onClose={() => setSelection(null)}
        />
      )}

      {editedEvent && (
        <EditCalendarEventForm
          // A new key for every event, so the form never keeps the text typed for another one.
          key={editedEvent.id}
          event={editedEvent}
          timeLabel={formatTimeRange(editedEvent.startTime, editedEvent.endTime, editedEvent.allDay)}
          onSave={handleSave}
          onAddTag={handleAddTag}
          onRemoveTag={handleRemoveTag}
          onDelete={handleDelete}
          onClose={() => setEditedEventId(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FBF7F2",
  },
  headerAction: {
    fontSize: 16,
    color: "#C2652A",
  },
  hint: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontSize: 13,
    color: "#7A6A5C",
  },
  filterRow: {
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  error: {
    marginHorizontal: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#E9B8B3",
    borderRadius: 8,
    backgroundColor: "#FBEAE8",
    padding: 10,
    color: "#B3261E",
  },
  calendar: {
    flex: 1,
  },
});
