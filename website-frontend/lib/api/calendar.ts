import { unstable_rethrow } from "next/navigation";
import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import type { CalendarEvent } from "@/lib/types";

const API_URL = process.env.API_URL ?? "http://localhost:8080";

export type GetCalendarEventsResult =
  | { ok: true; events: CalendarEvent[] }
  | { ok: false; message: string };

// Returns the events that overlap the range [start, end).
// Both are local date-times without a timezone, e.g. "2026-11-02T00:00:00".
export async function getCalendarEvents(start: string, end: string): Promise<GetCalendarEventsResult> {
  const query = new URLSearchParams({ start, end });
  let response: Response;
  try {
    // fetchApi already redirects on 401 and shows the forbidden page on 403.
    response = await fetchApi(`${API_URL}/core-service/calendar?${query}`);
  } catch (err) {
    // redirect() / forbidden() work by throwing, so they must not be swallowed here.
    unstable_rethrow(err);
    return { ok: false, message: "Could not load events. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, events: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "User not found." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The date range was rejected.");
    return { ok: false, message: `Could not load events: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type CreateCalendarEventResult =
  | { ok: true; event: CalendarEvent }
  | { ok: false; message: string };

// Saves a new event and returns it with the id given by the database.
// POST /core-service/calendar with
// { "title": "...", "description": "...", "startTime": "...", "endTime": "...", "allDay": false, "tagIds": [1, 2] }
export async function createCalendarEvent(
  title: string,
  description: string,
  startTime: string,
  endTime: string,
  allDay: boolean,
  tagIds: number[],
): Promise<CreateCalendarEventResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/calendar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: title,
        description: description,
        startTime: startTime,
        endTime: endTime,
        allDay: allDay,
        tagIds: tagIds,
      }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the event. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, event: await response.json() };
  }

  // 404 is also returned when one of the tags does not exist (e.g. it was deleted in the meantime),
  // so the message from the backend is shown together with the 400 errors below.
  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please check the entered event.");
    return { ok: false, message: `Could not save the event: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type UpdateCalendarEventResult =
  | { ok: true; event: CalendarEvent }
  | { ok: false; message: string };

// Saves the new time of an event after it was dragged or resized.
// PATCH /core-service/calendar/{eventId}/time with { "startTime": "...", "endTime": "...", "allDay": false }
export async function updateCalendarEventTime(
  eventId: number,
  startTime: string,
  endTime: string,
  allDay: boolean,
): Promise<UpdateCalendarEventResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/calendar/${eventId}/time`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startTime: startTime, endTime: endTime, allDay: allDay }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the new time. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, event: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This event no longer exists. Please reload the page." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The new time was rejected.");
    return { ok: false, message: `Could not save the new time: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}

export type UpdateCalendarEventDetailsResult =
  | { ok: true; event: CalendarEvent }
  | { ok: false; message: string };

// Saves the new title and description of an event, edited in the "Edit event" modal.
// PATCH /core-service/calendar/{eventId} with { "title": "...", "description": "..." }
export async function updateCalendarEventDetails(
  eventId: number,
  title: string,
  description: string,
): Promise<UpdateCalendarEventDetailsResult> {
  let response: Response;
  try {
    response = await fetchApi(`${API_URL}/core-service/calendar/${eventId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title, description: description }),
    });
  } catch (err) {
    unstable_rethrow(err);
    return { ok: false, message: "Could not save the event. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, event: await response.json() };
  }

  if (response.status === 404) {
    return { ok: false, message: "This event no longer exists. Please reload the page." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please check the entered event.");
    return { ok: false, message: `Could not save the event: ${reason}` };
  }

  return { ok: false, message: "Something went wrong on the server. Please try again later." };
}
