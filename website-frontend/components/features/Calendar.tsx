"use client"

import dynamic from "next/dynamic";
import themePlugin from "@fullcalendar/react/themes/monarch"; // YOUR THEME
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";
import type { CalendarOptions, DateSelectInfo, EventDisplayInfo, EventInput } from "@fullcalendar/react";
import { useState } from "react";
import AddCalendarEventModal, { NewCalendarEvent } from "@/components/features/AddCalendarEventModal";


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
  // 1. Create an array of event objects
const myEvents: EventInput[] = [
    {
      title: 'Team Meeting',
      start: '2026-10-30T10:00:00',
      end: '2026-10-30T11:30:00',
      roomNumber: '4B' ,
      test:"supetTestHahha"
    },
    {
      title: 'Dentist Appointment',
      start: '2026-10-30', // Changed from 'date' to 'start',
      test:"supetTestHahha"

      
    },
        {
      id: '1',
      title: 'Team Meeting',
      start: '2026-10-30T10:00:00',
      end: '2026-10-30T11:30:00',
      roomNumber: '4B' ,
      test:"supetTestHahha"
    }
  ];

  // Events live only in this component for now, they are not sent to the backend yet.
  const [events, setEvents] = useState<EventInput[]>(myEvents);
  // The time range the user selected on the calendar. While it is set, the modal is open.
  const [selection, setSelection] = useState<DateSelectInfo | null>(null);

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
      },
    ]);
    closeModal();
  }

  return (
    <>
      <p className="mb-2 text-sm text-stone-600">Click or drag over the calendar to add an event.</p>
      <FullCalendar
        plugins={[themePlugin,dayGridPlugin,timeGridPlugin,interactionPlugin]}
        initialView="timeGridWeek"
        events={events} // 2. Hand the array to the calendar
        eventContent={renderEventContent}
        editable={true}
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


