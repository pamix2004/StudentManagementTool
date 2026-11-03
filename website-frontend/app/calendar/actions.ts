"use server";

import {
  getCalendarEvents,
  updateCalendarEventTime,
  type GetCalendarEventsResult,
  type UpdateCalendarEventResult,
} from "@/lib/api/calendar";

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
export async function getCalendarEventsAction(start: string, end: string): Promise<GetCalendarEventsResult> {
  return getCalendarEvents(start, end);
}

export async function updateCalendarEventTimeAction(
  eventId: number,
  startTime: string,
  endTime: string,
  allDay: boolean,
): Promise<UpdateCalendarEventResult> {
  return updateCalendarEventTime(eventId, startTime, endTime, allDay);
}
