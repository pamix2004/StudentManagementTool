"use client"

import FullCalendar from "@fullcalendar/react";
import themePlugin from "@fullcalendar/react/themes/monarch"; // YOUR THEME
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import interactionPlugin from "@fullcalendar/react/interaction";


// stylesheets
import '@fullcalendar/react/skeleton.css'; // ALWAYS NEED SKELETON
import '@fullcalendar/react/themes/monarch/theme.css'; // YOUR THEME
import '@fullcalendar/react/themes/monarch/palettes/purple.css'; // YOUR THEME'S PALETTE

export default function Calendar() {
  // 1. Create an array of event objects
const myEvents = [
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

  return (
    <FullCalendar
        plugins={[themePlugin,dayGridPlugin,timeGridPlugin,interactionPlugin]}
        initialView="timeGridWeek"
      events={myEvents} // 2. Hand the array to the calendar
      eventContent={renderEventContent}
      editable={true}
     
    />
  );
}

function renderEventContent(eventInfo) {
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


