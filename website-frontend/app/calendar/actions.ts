"use server";

import {
  createCalendarEvent,
  getCalendarEvents,
  updateCalendarEventDetails,
  updateCalendarEventTime,
  type CreateCalendarEventResult,
  type GetCalendarEventsResult,
  type UpdateCalendarEventDetailsResult,
  type UpdateCalendarEventResult,
} from "@/lib/api/calendar";

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
export async function getCalendarEventsAction(start: string, end: string): Promise<GetCalendarEventsResult> {
  return getCalendarEvents(start, end);
}

export async function createCalendarEventAction(
  title: string,
  description: string,
  startTime: string,
  endTime: string,
  allDay: boolean,
): Promise<CreateCalendarEventResult> {
  const trimmedTitle = title.trim();
  if (trimmedTitle.length === 0) {
    return { ok: false, message: "The event needs a title." };
  }

  return createCalendarEvent(trimmedTitle, description.trim(), startTime, endTime, allDay);
}

export async function updateCalendarEventTimeAction(
  eventId: number,
  startTime: string,
  endTime: string,
  allDay: boolean,
): Promise<UpdateCalendarEventResult> {
  return updateCalendarEventTime(eventId, startTime, endTime, allDay);
}

export async function updateCalendarEventDetailsAction(
  eventId: number,
  title: string,
  description: string,
): Promise<UpdateCalendarEventDetailsResult> {
  const trimmedTitle = title.trim();
  if (trimmedTitle.length === 0) {
    return { ok: false, message: "The event needs a title." };
  }

  return updateCalendarEventDetails(eventId, trimmedTitle, description.trim());
}
