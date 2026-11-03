"use client"

import dynamic from "next/dynamic";
import themePlugin from "@fullcalendar/react/themes/monarch"; // YOUR THEME
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import type { CalendarApi, CalendarOptions, DateSelectInfo, DatesSetInfo, EventChangeInfo, EventDisplayInfo, EventInput } from "@fullcalendar/react";
import { useRef, useState } from "react";
import AddCalendarEventModal, { NewCalendarEvent } from "@/components/features/AddCalendarEventModal";
import { getCalendarEventsAction, updateCalendarEventTimeAction } from "@/app/calendar/actions";
import type { GetCalendarEventsResult, UpdateCalendarEventResult } from "@/lib/api/calendar";
import type { CalendarEvent as CalendarEventDto } from "@/lib/types";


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

export default function Calendar() {
  // Events of the range the user is currently looking at, loaded from the backend.
  // Events added with the modal live only in this state for now, they are not sent to the backend yet.
  const [events, setEvents] = useState<EventInput[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Counts requests, so an older response that arrives late (user clicked "next" quickly) is ignored.
  const latestRequest = useRef(0);
  // The time range the user selected on the calendar. While it is set, the modal is open.
  const [selection, setSelection] = useState<DateSelectInfo | null>(null);
  // Which week is shown, relative to the current one: -1 = last week, 0 = this week, 1 = next week.
  // null when the prev / next arrows moved further away, then no week button is highlighted.
  const [weekOffset, setWeekOffset] = useState<number | null>(0);
  // FullCalendar's API object, used by the week buttons to move the calendar to another date.
  // It is taken from datesSet, because next/dynamic does not pass a ref through to FullCalendar.
  const calendarApi = useRef<CalendarApi | null>(null);

  function showWeek(offset: number) {
    if (calendarApi.current === null) {
      return;
    }
    // Shows the week that contains this date. This triggers datesSet, which loads the events
    // and updates weekOffset.
    calendarApi.current.gotoDate(dateInWeek(offset));
  }

  // Custom toolbar buttons, placed in headerToolbar below by their names.
  // The button of the week that is currently shown is drawn as the primary (highlighted) one.
  const weekButtons = {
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

  function handleAdd({ title, description }: NewCalendarEvent) {
    if (!selection) return;
    setEvents((current) => [
      ...current,
      {
        id: crypto.randomUUID(),
        title,
        start: selection.start,
        end: selection.end,
        allDay: selection.allDay,
        // Unknown fields end up in event.extendedProps.
        description,
        // Not in the backend yet, so moving it must not send a request.
        localOnly: true,
      },
    ]);
    closeModal();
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

    if (event.extendedProps.localOnly === true) {
      replaceEvent({
        id: event.id,
        title: event.title,
        start: start,
        end: end,
        allDay: event.allDay,
        description: event.extendedProps.description,
        localOnly: true,
      });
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

  return (
    <>
      <p className="mb-2 text-sm text-stone-600">
        Click or drag over the calendar to add an event.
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
        headerToolbar={{ start: "prev,next title", end: "lastWeek,thisWeek,nextWeek" }}
        buttons={weekButtons}
        events={events}
        datesSet={handleDatesSet}
        eventContent={renderEventContent}
        editable={true}
        eventChange={handleEventChange}
        // Always give events an end time. Without it FullCalendar clears the end when an event is
        // dragged between the all-day row and the time grid, and the backend requires one.
        forceEventDuration={true}
        selectable={true}
        select={setSelection}
      />
      {selection && (
        <AddCalendarEventModal
          timeLabel={formatSelection(selection)}
          onAdd={handleAdd}
          onClose={closeModal}
        />
      )}
    </>
  );
}

// Today's date moved by the given number of weeks, e.g. -1 gives the same weekday last week.
function dateInWeek(offset: number): Date {
  const date = new Date();
  date.setDate(date.getDate() + offset * 7);
  return date;
}

// Returns -1, 0 or 1 when the shown range is last, this or next week, otherwise null.
// Checks which of those dates falls inside the range, so it works whichever day the week starts on.
function findWeekOffset(rangeStart: Date, rangeEnd: Date): number | null {
  for (let offset = -1; offset <= 1; offset++) {
    const date = dateInWeek(offset);
    if (date >= rangeStart && date < rangeEnd) {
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
  };
}

// e.g. "Oct 30, 2026, 10:00 AM – 11:30 AM" or "Oct 30, 2026, all day".
function formatSelection({ start, end, allDay }: DateSelectInfo) {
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

function renderEventContent(eventInfo: EventDisplayInfo) {
  console.log(eventInfo);
  return (
    <>
    <div style={
      {
        backgroundColor:"red",
        display:"block",
        width:"100%",
        height:"100%"
      }
    }>
      <b>{eventInfo.event.extendedProps.test}</b>
      <i>{eventInfo.event.title}</i>
      <i>{eventInfo.event.extendedProps.test}</i>
      
    </div>
    </>
  );
}


