"use dom";

// FullCalendar draws HTML, so this component runs inside a web view ("use dom").
// It only shows the calendar and reports what the user did. Loading and saving events
// happens in CalendarScreen, which passes the events in and receives the callbacks below.

import FullCalendar from "@fullcalendar/react";
import type {
  CalendarRef,
  DateClickInfo,
  DateSelectInfo,
  DatesSetInfo,
  EventChangeInfo,
  EventClickInfo,
  EventDisplayInfo,
  EventInput,
} from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import themePlugin from "@fullcalendar/react/themes/monarch";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import { useMemo, useRef, useState } from "react";
import { toLocalDateTime } from "@/lib/calendarDates";
import type { CalendarEvent, Tag } from "@/lib/types";

import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/monarch/theme.css";
import "@fullcalendar/react/themes/monarch/palettes/purple.css";
import "./FullCalendarView.css";

// How long a finger has to rest on the calendar before an event is picked up or a selection starts.
// Shorter touches scroll the calendar or count as a tap.
const LONG_PRESS_MS = 500;
// Length of an event created by tapping an empty slot, the same as one row of the time grid.
const TAPPED_SLOT_MINUTES = 30;

// The week starts on Sunday. FullCalendar gets the same value, so the week buttons
// and the calendar agree on where a week begins.
const FIRST_DAY_OF_WEEK = 0;

// A view that shows 3 days next to each other. "Day" and "Week" are built into FullCalendar.
const calendarViews = {
  timeGridThreeDay: { type: "timeGrid", duration: { days: 3 } },
};

// Everything crosses the bridge between the web view and the app as JSON, so dates are passed
// as local date-time strings (e.g. "2026-11-02T10:00:00") and the callbacks are async.
type Props = {
  events: CalendarEvent[];
  // The visible range changed (first render, prev / next, the week buttons, another view).
  onRangeChange: (start: string, end: string) => Promise<void>;
  // The user tapped an empty slot or selected a time range.
  onSelect: (start: string, end: string, allDay: boolean) => Promise<void>;
  onEventPress: (eventId: number) => Promise<void>;
  // An event was dragged to another time or resized. Resolves to false when saving failed,
  // then the event is moved back.
  onEventTimeChange: (eventId: number, start: string, end: string, allDay: boolean) => Promise<boolean>;
  // Options of the web view itself, e.g. its size.
  dom?: import("expo/dom").DOMProps;
};

export default function FullCalendarView({ events, onRangeChange, onSelect, onEventPress, onEventTimeChange }: Props) {
  const calendarRef = useRef<CalendarRef>(null);
  // Which week the shown days belong to, relative to the current one: -1 = last week, 0 = this week,
  // 1 = next week. null when they are further away or spread over two weeks, then no week button
  // is highlighted.
  const [weekOffset, setWeekOffset] = useState<number | null>(0);
  // When the last selection was reported, see handleDateClick.
  const lastSelectAt = useRef(0);

  // The events arrive as a new array every time the screen re-renders, even when nothing changed.
  // FullCalendar would then rebuild all events, so the list is only rebuilt when its content changes.
  const eventsJson = JSON.stringify(events);
  const eventInputs = useMemo(() => (JSON.parse(eventsJson) as CalendarEvent[]).map(toEventInput), [eventsJson]);

  function showWeek(offset: number) {
    // Moves the calendar to this date: the week view shows the week that contains it, the day and
    // 3-day views start on it. This triggers datesSet, which updates weekOffset.
    calendarRef.current?.getApi().gotoDate(dateInWeek(offset));
  }

  // Toolbar buttons, placed in the toolbars below by their names.
  const toolbarButtons = {
    // Buttons named after a view switch the calendar to that view. FullCalendar highlights the
    // one that is currently shown, only their labels are set here.
    timeGridDay: { text: "Day" },
    timeGridThreeDay: { text: "3 days" },
    timeGridWeek: { text: "Week" },
    // Custom buttons. The button of the week that is currently shown is drawn as the primary
    // (highlighted) one.
    lastWeek: { text: "Last week", isPrimary: weekOffset === -1, click: () => showWeek(-1) },
    thisWeek: { text: "This week", isPrimary: weekOffset === 0, click: () => showWeek(0) },
    nextWeek: { text: "Next week", isPrimary: weekOffset === 1, click: () => showWeek(1) },
  };

  // FullCalendar calls this on the first render and every time the visible range changes.
  function handleDatesSet({ start, end, view }: DatesSetInfo) {
    setWeekOffset(findWeekOffset(view.currentStart, view.currentEnd));
    onRangeChange(toLocalDateTime(start), toLocalDateTime(end));
  }

  // Called after holding a finger on an empty slot (and optionally dragging over more slots).
  async function handleSelect(info: DateSelectInfo) {
    lastSelectAt.current = Date.now();
    await onSelect(toLocalDateTime(info.start), toLocalDateTime(info.end), info.allDay);
    // The form now covers the calendar, so the highlighted range can be removed.
    calendarRef.current?.getApi().unselect();
  }

  // Called after a short tap on an empty slot. On a touch screen that does not select anything,
  // so the tapped slot is used as the range of the new event.
  function handleDateClick(info: DateClickInfo) {
    // Lifting the finger after a selection also counts as a tap, that one is already handled by handleSelect.
    if (Date.now() - lastSelectAt.current < 500) {
      return;
    }

    const end = new Date(info.date);
    if (info.allDay) {
      end.setDate(end.getDate() + 1);
    } else {
      end.setMinutes(end.getMinutes() + TAPPED_SLOT_MINUTES);
    }
    onSelect(toLocalDateTime(info.date), toLocalDateTime(end), info.allDay);
  }

  function handleEventClick(info: EventClickInfo) {
    onEventPress(Number(info.event.id));
  }

  // FullCalendar calls this when the user drops a dragged event or finishes resizing one.
  // The calendar already shows the new time, so if saving fails the event is moved back.
  async function handleEventChange(info: EventChangeInfo) {
    const { id, start, end, allDay } = info.event;
    // Cannot happen with forceEventDuration turned on, but the types allow null.
    if (start === null || end === null) {
      info.revert();
      return;
    }

    let saved = false;
    try {
      saved = await onEventTimeChange(Number(id), toLocalDateTime(start), toLocalDateTime(end), allDay);
    } catch {
      // The app side threw, treated the same as a failed save.
    }
    if (!saved) {
      info.revert();
    }
  }

  return (
    <div className="calendar-root">
      <FullCalendar
        ref={calendarRef}
        plugins={[themePlugin, dayGridPlugin, timeGridPlugin, interactionPlugin]}
        initialView="timeGridWeek"
        height="100%"
        // Buttons separated by commas are shown joined together as one group.
        // A space starts a new group, so the arrows and the title are separate.
        // The phone screen is too narrow for all the buttons in one row, so the week buttons
        // are placed in a second toolbar below the calendar.
        headerToolbar={{ start: "prev,next title", end: "timeGridDay,timeGridThreeDay,timeGridWeek" }}
        footerToolbar={{ center: "lastWeek,thisWeek,nextWeek" }}
        buttons={toolbarButtons}
        views={calendarViews}
        firstDay={FIRST_DAY_OF_WEEK}
        events={eventInputs}
        datesSet={handleDatesSet}
        eventContent={renderEventContent}
        editable={true}
        eventChange={handleEventChange}
        // Always give events an end time. Without it FullCalendar clears the end when an event is
        // dragged between the all-day row and the time grid, and the backend requires one.
        forceEventDuration={true}
        selectable={true}
        select={handleSelect}
        dateClick={handleDateClick}
        eventClick={handleEventClick}
        longPressDelay={LONG_PRESS_MS}
      />
    </div>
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

// Strings without a timezone are read by FullCalendar as local time, which matches how they are stored.
function toEventInput(event: CalendarEvent): EventInput {
  return {
    id: String(event.id),
    title: event.title,
    start: event.startTime,
    end: event.endTime,
    allDay: event.allDay,
    // Unknown fields end up in event.extendedProps.
    tags: event.tags,
  };
}

// Draws an event block on the calendar: time, title and the names of its tags.
// The full details are shown after tapping the event.
function renderEventContent(eventInfo: EventDisplayInfo) {
  // extendedProps is typed as "any" by FullCalendar, so the tags are checked before they are used.
  const tags: Tag[] = Array.isArray(eventInfo.event.extendedProps.tags) ? eventInfo.event.extendedProps.tags : [];
  const tagNames = tags.map((tag) => tag.name).join(", ");

  return (
    <div className="calendar-event">
      <div className="calendar-event-line">{eventInfo.timeText}</div>
      <div className="calendar-event-line calendar-event-title">{eventInfo.event.title}</div>
      {tagNames !== "" && <div className="calendar-event-line calendar-event-tags">{tagNames}</div>}
    </div>
  );
}
