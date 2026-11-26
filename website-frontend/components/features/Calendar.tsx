"use client"

import dynamic from "next/dynamic";
import themePlugin from "@fullcalendar/react/themes/monarch"; // YOUR THEME
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import type { CalendarApi, CalendarOptions, DateSelectInfo, DatesSetInfo, EventChangeInfo, EventClickInfo, EventDisplayInfo, EventInput } from "@fullcalendar/react";
import { useMemo, useRef, useState } from "react";
import AddCalendarEventModal, { NewCalendarEvent } from "@/components/features/AddCalendarEventModal";
import EditCalendarEventModal, { EditedCalendarEvent } from "@/components/features/EditCalendarEventModal";
import { addTagToCalendarEventAction, createCalendarEventAction, deleteCalendarEventAction, getCalendarEventsAction, removeTagFromCalendarEventAction, updateCalendarEventDetailsAction, updateCalendarEventTimeAction } from "@/app/calendar/actions";
import type { CreateCalendarEventResult, DeleteCalendarEventResult, GetCalendarEventsResult, UpdateCalendarEventDetailsResult, UpdateCalendarEventResult } from "@/lib/api/calendar";
import type { CalendarEvent as CalendarEventDto, Tag } from "@/lib/types";
import TagFilter from "@/components/ui/TagFilter";
import { matchesTagFilter } from "@/lib/tagFilter";


// stylesheets
import '@fullcalendar/react/skeleton.css'; // ALWAYS NEED SKELETON
import '@fullcalendar/react/themes/monarch/theme.css'; // YOUR THEME
import '@fullcalendar/react/themes/monarch/palettes/purple.css'; // YOUR THEME'S PALETTE

// FullCalendar reads the current date (new Date()) while rendering, which Next.js does not allow
// during server prerendering. It also should use the user's timezone, so render it only in the browser.
const FullCalendar = dynamic<CalendarOptions>(() => import("@fullcalendar/react"), {
  ssr: false,
  loading: () => <p className="text-stone-500">Loading calendar...</p>,
});

// The week starts on Sunday. FullCalendar gets the same value, so the week buttons
// and the calendar agree on where a week begins.
const FIRST_DAY_OF_WEEK = 0;

// A view that shows 3 days next to each other. "Day" and "Week" are built into FullCalendar.
const calendarViews = {
  timeGridThreeDay: { type: "timeGrid", duration: { days: 3 } },
};

// The values of a clicked event that the edit modal needs.
type ClickedEvent = {
  id: string;
  title: string;
  description: string;
  timeLabel: string;
  tags: Tag[];
};

// allTags: all tags of the user for the tag filter, null when they could not be loaded.
export default function Calendar({ allTags }: { allTags: Tag[] | null }) {
  // Events of the range the user is currently looking at, loaded from the backend.
  const [events, setEvents] = useState<EventInput[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Counts requests, so an older response that arrives late (user clicked "next" quickly) is ignored.
  const latestRequest = useRef(0);
  // The time range the user selected on the calendar. While it is set, the modal is open.
  const [selection, setSelection] = useState<DateSelectInfo | null>(null);
  // The event the user clicked on. While it is set, the edit modal is open.
  const [clickedEvent, setClickedEvent] = useState<ClickedEvent | null>(null);
  // Which week the shown days belong to, relative to the current one: -1 = last week, 0 = this week,
  // 1 = next week. null when they are further away or spread over two weeks, then no week button
  // is highlighted.
  const [weekOffset, setWeekOffset] = useState<number | null>(0);
  // FullCalendar's API object, used by the week buttons to move the calendar to another date.
  // It is taken from datesSet, because next/dynamic does not pass a ref through to FullCalendar.
  const calendarApi = useRef<CalendarApi | null>(null);
  // Tags chosen in the tag filter. Empty means all events are shown.
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  // The events FullCalendar draws: only the ones that match the tag filter. Hidden events stay in
  // `events`, so they come back when the filter changes.
  // useMemo keeps the same array between renders until events or the filter change. FullCalendar
  // resets its events whenever it gets a new array, which would move a just-dragged event back to its
  // old time while the change is still being saved (see handleEventChange).
  const visibleEvents = useMemo(
    function (): EventInput[] {
      const matching: EventInput[] = [];
      for (const item of events) {
        if (matchesTagFilter(getEventTags(item), selectedTagIds)) {
          matching.push(item);
        }
      }
      return matching;
    },
    [events, selectedTagIds],
  );

  function showWeek(offset: number) {
    if (calendarApi.current === null) {
      return;
    }
    // Moves the calendar to this date: the week view shows the week that contains it, the day and
    // 3-day views start on it. This triggers datesSet, which loads the events and updates weekOffset.
    calendarApi.current.gotoDate(dateInWeek(offset));
  }

  // Toolbar buttons, placed in headerToolbar below by their names.
  const toolbarButtons = {
    // Buttons named after a view switch the calendar to that view. FullCalendar highlights the
    // one that is currently shown, only their labels are set here.
    timeGridDay: { text: "Day" },
    timeGridThreeDay: { text: "3 days" },
    timeGridWeek: { text: "Week" },
    // Custom buttons. The button of the week that is currently shown is drawn as the primary
    // (highlighted) one.
    lastWeek: {
      text: "Last week",
      isPrimary: weekOffset === -1,
      click: function () {
        showWeek(-1);
      },
    },
    thisWeek: {
      text: "This week",
      isPrimary: weekOffset === 0,
      click: function () {
        showWeek(0);
      },
    },
    nextWeek: {
      text: "Next week",
      isPrimary: weekOffset === 1,
      click: function () {
        showWeek(1);
      },
    },
  };

  // FullCalendar calls this on the first render and every time the visible range changes
  // (prev / next / today, switching the view), so only the events the user can see are loaded.
  async function handleDatesSet({ start, end, view }: DatesSetInfo) {
    calendarApi.current = view.calendar;
    setWeekOffset(findWeekOffset(view.currentStart, view.currentEnd));

    const requestId = ++latestRequest.current;
    setLoading(true);
    setError(null);

    let result: GetCalendarEventsResult;
    try {
      result = await getCalendarEventsAction(toLocalDateTime(start), toLocalDateTime(end));
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not load events. Please try again." };
    }
    if (requestId !== latestRequest.current) return;

    if (result.ok) {
      setEvents(result.events.map(toEventInput));
    } else {
      setError(result.message);
    }
    setLoading(false);
  }

  function closeModal() {
    // Removes the highlighted selection from the calendar.
    selection?.view.calendar.unselect();
    setSelection(null);
  }

  // Saves the new event in the backend. Returns an error message for the modal to show,
  // or null when the event was saved (then the modal is closed).
  async function handleAdd(newEvent: NewCalendarEvent): Promise<string | null> {
    if (selection === null) {
      return null;
    }

    let result: CreateCalendarEventResult;
    try {
      result = await createCalendarEventAction(
        newEvent.title,
        newEvent.description,
        toLocalDateTime(selection.start),
        toLocalDateTime(selection.end),
        selection.allDay,
        newEvent.tagIds,
      );
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not save the event. Please try again." };
    }

    if (!result.ok) {
      return result.message;
    }

    // The saved event comes back with the id from the database, so it can be dragged right away.
    const savedEvent = toEventInput(result.event);
    setEvents(function (current: EventInput[]): EventInput[] {
      const updated: EventInput[] = [];
      for (const item of current) {
        updated.push(item);
      }
      updated.push(savedEvent);
      return updated;
    });
    closeModal();
    return null;
  }

  // FullCalendar calls this when the user clicks an existing event. The values are copied out,
  // because FullCalendar's event object is replaced whenever the events list changes.
  function handleEventClick(info: EventClickInfo) {
    const event = info.event;
    if (event.start === null || event.end === null) {
      return;
    }

    let description = "";
    if (typeof event.extendedProps.description === "string") {
      description = event.extendedProps.description;
    }

    setClickedEvent({
      id: event.id,
      title: event.title,
      description: description,
      timeLabel: formatTimeRange(event.start, event.end, event.allDay),
      tags: getEventTags(event.extendedProps),
    });
  }

  // Saves the new title and description in the backend. Returns an error message for the modal
  // to show, or null when the changes were saved (then the modal is closed).
  async function handleEdit(editedEvent: EditedCalendarEvent): Promise<string | null> {
    if (clickedEvent === null) {
      return null;
    }

    let result: UpdateCalendarEventDetailsResult;
    try {
      result = await updateCalendarEventDetailsAction(
        Number(clickedEvent.id),
        editedEvent.title,
        editedEvent.description,
      );
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not save the event. Please try again." };
    }

    if (!result.ok) {
      return result.message;
    }

    // The saved event comes back from the backend, so the calendar shows exactly what was stored.
    replaceEvent(toEventInput(result.event));
    setClickedEvent(null);
    return null;
  }

  // Deletes the event open in the edit modal. Returns an error message for the modal to show,
  // or null when the event was deleted (then it is removed from the calendar and the modal is closed).
  async function handleDelete(): Promise<string | null> {
    if (clickedEvent === null) {
      return null;
    }
    const deletedId = clickedEvent.id;

    let result: DeleteCalendarEventResult;
    try {
      result = await deleteCalendarEventAction(Number(deletedId));
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not delete the event. Please try again." };
    }

    if (!result.ok) {
      return result.message;
    }

    setEvents(function (current: EventInput[]): EventInput[] {
      const remaining: EventInput[] = [];
      for (const item of current) {
        if (item.id !== deletedId) {
          remaining.push(item);
        }
      }
      return remaining;
    });
    setClickedEvent(null);
    return null;
  }

  // Attaches a tag to the event open in the edit modal. Returns an error message for the modal to show, or null.
  async function handleAddTag(tagId: number): Promise<string | null> {
    if (clickedEvent === null) {
      return null;
    }

    let result: UpdateCalendarEventResult;
    try {
      result = await addTagToCalendarEventAction(Number(clickedEvent.id), tagId);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not add the tag. Please try again." };
    }
    return applyTagChange(result);
  }

  // Detaches a tag from the event open in the edit modal. Returns an error message for the modal to show, or null.
  async function handleRemoveTag(tagId: number): Promise<string | null> {
    if (clickedEvent === null) {
      return null;
    }

    let result: UpdateCalendarEventResult;
    try {
      result = await removeTagFromCalendarEventAction(Number(clickedEvent.id), tagId);
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not remove the tag. Please try again." };
    }
    return applyTagChange(result);
  }

  // After a tag was added or removed, shows the event's new tags both on the calendar and in the open modal.
  function applyTagChange(result: UpdateCalendarEventResult): string | null {
    if (!result.ok) {
      return result.message;
    }

    const savedEvent = result.event;
    replaceEvent(toEventInput(savedEvent));
    // Only the tags are copied, so a title the user is still typing in the modal is not overwritten.
    setClickedEvent(function (current: ClickedEvent | null): ClickedEvent | null {
      // The modal was closed (or another event opened) before the response arrived.
      if (current === null || current.id !== String(savedEvent.id)) {
        return current;
      }
      return {
        id: current.id,
        title: current.title,
        description: current.description,
        timeLabel: current.timeLabel,
        tags: savedEvent.tags,
      };
    });
    return null;
  }

  // FullCalendar calls this when the user drops a dragged event or finishes resizing one.
  // The calendar already shows the new time, so if saving fails the event is moved back.
  async function handleEventChange(info: EventChangeInfo) {
    const event = info.event;
    const start = event.start;
    const end = event.end;
    // Cannot happen with forceEventDuration turned on, but the types allow null.
    if (start === null || end === null) {
      info.revert();
      return;
    }

    setError(null);
    let result: UpdateCalendarEventResult;
    try {
      result = await updateCalendarEventTimeAction(
        Number(event.id),
        toLocalDateTime(start),
        toLocalDateTime(end),
        event.allDay,
      );
    } catch {
      // The action itself failed, e.g. the Next.js server cannot be reached.
      result = { ok: false, message: "Could not save the new time. Please try again." };
    }

    if (result.ok) {
      replaceEvent(toEventInput(result.event));
    } else {
      info.revert();
      setError(result.message);
    }
  }

  // Puts the moved event into the state as well. Otherwise FullCalendar would move it back to the
  // old time the next time the events list changes (e.g. after adding another event).
  function replaceEvent(changedEvent: EventInput) {
    setEvents(function (current: EventInput[]): EventInput[] {
      const updated: EventInput[] = [];
      for (const item of current) {
        if (item.id === changedEvent.id) {
          updated.push(changedEvent);
        } else {
          updated.push(item);
        }
      }
      return updated;
    });
  }

  let editModal = null;
  if (clickedEvent !== null) {
    editModal = (
      <EditCalendarEventModal
        // A new key for every event, so the form starts with that event's values.
        key={clickedEvent.id}
        initialTitle={clickedEvent.title}
        initialDescription={clickedEvent.description}
        timeLabel={clickedEvent.timeLabel}
        tags={clickedEvent.tags}
        onSave={handleEdit}
        onAddTag={handleAddTag}
        onRemoveTag={handleRemoveTag}
        onDelete={handleDelete}
        onClose={() => setClickedEvent(null)}
      />
    );
  }

  return (
    <>
      <div className="mb-2">
        <TagFilter
          tags={allTags}
          selectedTagIds={selectedTagIds}
          onChange={setSelectedTagIds}
          shownCount={visibleEvents.length}
          totalCount={events.length}
          itemName="events in this view"
        />
      </div>
      <p className="mb-2 text-sm text-stone-600">
        Click or drag over the calendar to add an event. Click an event to edit it or change its tags.
        {/* Kept on the same line so the calendar does not jump while loading. */}
        {loading && <span className="ml-2 text-stone-500">Loading events...</span>}
      </p>
      {error && (
        <p role="alert" className="mb-2 rounded border border-red-500/40 bg-red-500/10 px-2 py-1.5 text-sm text-red-700">
          {error}
        </p>
      )}
      <FullCalendar
        plugins={[themePlugin,dayGridPlugin,timeGridPlugin,interactionPlugin]}
        initialView="timeGridWeek"
        // Buttons separated by commas are shown joined together as one group.
        // A space starts a new group, so the arrows and the title are separate.
        headerToolbar={{
          start: "prev,next title",
          center: "timeGridDay,timeGridThreeDay,timeGridWeek",
          end: "lastWeek,thisWeek,nextWeek",
        }}
        buttons={toolbarButtons}
        views={calendarViews}
        firstDay={FIRST_DAY_OF_WEEK}
        events={visibleEvents}
        datesSet={handleDatesSet}
        eventContent={renderEventContent}
        editable={true}
        eventChange={handleEventChange}
        // Always give events an end time. Without it FullCalendar clears the end when an event is
        // dragged between the all-day row and the time grid, and the backend requires one.
        forceEventDuration={true}
        selectable={true}
        select={setSelection}
        eventClick={handleEventClick}
      />
      {selection && (
        <AddCalendarEventModal
          timeLabel={formatTimeRange(selection.start, selection.end, selection.allDay)}
          onAdd={handleAdd}
          onClose={closeModal}
        />
      )}
      {editModal}
    </>
  );
}

// Today's date moved by the given number of weeks, e.g. -1 gives the same weekday last week.
function dateInWeek(offset: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + offset * 7);
  return date;
}

// Midnight of the first day of the week that contains the given date.
function startOfWeek(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  // How many days have passed since the week started, e.g. 2 on a Tuesday when weeks start on Sunday.
  const daysSinceWeekStart = (start.getDay() - FIRST_DAY_OF_WEEK + 7) % 7;
  start.setDate(start.getDate() - daysSinceWeekStart);
  return start;
}

// Returns -1, 0 or 1 when all the shown days are inside last, this or next week, otherwise null.
// The week view shows exactly one week, the day and 3-day views show a part of one.
function findWeekOffset(rangeStart: Date, rangeEnd: Date): number | null {
  for (let offset = -1; offset <= 1; offset++) {
    const weekStart = startOfWeek(dateInWeek(offset));
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 7);
    if (rangeStart >= weekStart && rangeEnd <= weekEnd) {
      return offset;
    }
  }
  return null;
}

// The backend stores times without a timezone, so the range is sent as the user's local
// wall-clock time, e.g. "2026-11-02T00:00:00" (toISOString() would convert it to UTC).
function toLocalDateTime(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

// Strings without a timezone are read by FullCalendar as local time, which matches how they are stored.
function toEventInput(event: CalendarEventDto): EventInput {
  return {
    id: String(event.id),
    title: event.title,
    start: event.startTime,
    end: event.endTime,
    allDay: event.allDay,
    // Unknown fields end up in event.extendedProps.
    description: event.description,
    tags: event.tags,
  };
}

// extendedProps is typed as "any" by FullCalendar, so the tags are checked before they are used.
function getEventTags(extendedProps: Record<string, unknown>): Tag[] {
  const tags = extendedProps.tags;
  if (Array.isArray(tags)) {
    return tags;
  }
  return [];
}

// e.g. "Oct 30, 2026, 10:00 AM – 11:30 AM" or "Oct 30, 2026, all day".
function formatTimeRange(start: Date, end: Date, allDay: boolean): string {
  if (allDay) {
    // For all-day selections the end is exclusive: selecting only Oct 30 gives end = Oct 31.
    const lastDay = new Date(end.getTime() - 1);
    const range = start.toDateString() === lastDay.toDateString()
      ? start.toLocaleDateString(undefined, { dateStyle: "medium" })
      : `${start.toLocaleDateString(undefined, { dateStyle: "medium" })} – ${lastDay.toLocaleDateString(undefined, { dateStyle: "medium" })}`;
    return `${range}, all day`;
  }
  const sameDay = start.toDateString() === end.toDateString();
  const startLabel = start.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  const endLabel = sameDay
    ? end.toLocaleTimeString(undefined, { timeStyle: "short" })
    : end.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  return `${startLabel} – ${endLabel}`;
}

// Draws an event block on the calendar: time, title and the names of its tags.
// Long text is cut off with "...", the full details are shown after clicking the event.
function renderEventContent(eventInfo: EventDisplayInfo) {
  const tags = getEventTags(eventInfo.event.extendedProps);

  let tagsLine = null;
  if (tags.length > 0) {
    const tagNames: string[] = [];
    for (const tag of tags) {
      tagNames.push(tag.name);
    }
    tagsLine = <div className="truncate text-xs opacity-90">{tagNames.join(", ")}</div>;
  }

  return (
    <div className="h-full w-full overflow-hidden px-0.5">
      <div className="truncate text-xs">{eventInfo.timeText}</div>
      <div className="truncate font-medium">{eventInfo.event.title}</div>
      {tagsLine}
    </div>
  );
}
