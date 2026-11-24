import { fetchApi, readErrorMessage } from "@/lib/apiClient";
import { API_URL } from "@/lib/config";
import type { CalendarEvent } from "@/lib/types";

const CALENDAR_URL = `${API_URL}/core-service/calendar`;

const SESSION_EXPIRED = "Your session has expired. Please log in again.";
const SERVER_ERROR = "Something went wrong on the server. Please try again later.";

export type GetCalendarEventsResult =
  | { ok: true; events: CalendarEvent[] }
  | { ok: false; message: string };

// GET /core-service/calendar?start=...&end=... returns the events that overlap the range [start, end).
// Both are local date-times without a timezone, e.g. "2026-11-02T00:00:00".
export async function getCalendarEvents(start: string, end: string): Promise<GetCalendarEventsResult> {
  const query = `start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
  let response: Response;
  try {
    response = await fetchApi(`${CALENDAR_URL}?${query}`);
  } catch {
    return { ok: false, message: "Could not load events. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, events: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: SESSION_EXPIRED };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The date range was rejected.");
    return { ok: false, message: `Could not load events: ${reason}` };
  }

  return { ok: false, message: SERVER_ERROR };
}

// Creating an event and every kind of update answer with the whole saved event.
export type SaveCalendarEventResult =
  | { ok: true; event: CalendarEvent }
  | { ok: false; message: string };

// POST /core-service/calendar with
// { "title": "...", "description": "...", "startTime": "...", "endTime": "...", "allDay": false, "tagIds": [1, 2] }
export async function createCalendarEvent(
  title: string,
  description: string,
  startTime: string,
  endTime: string,
  allDay: boolean,
  tagIds: number[],
): Promise<SaveCalendarEventResult> {
  let response: Response;
  try {
    response = await fetchApi(CALENDAR_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, startTime, endTime, allDay, tagIds }),
    });
  } catch {
    return { ok: false, message: "Could not save the event. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, event: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: SESSION_EXPIRED };
  }

  // 404 is also answered when one of the tags does not exist any more, the backend message says so.
  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please check the entered event.");
    return { ok: false, message: `Could not save the event: ${reason}` };
  }

  return { ok: false, message: SERVER_ERROR };
}

// Saves the new time of an event after it was dragged or resized.
// PATCH /core-service/calendar/{eventId}/time with { "startTime": "...", "endTime": "...", "allDay": false }
export async function updateCalendarEventTime(
  eventId: number,
  startTime: string,
  endTime: string,
  allDay: boolean,
): Promise<SaveCalendarEventResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CALENDAR_URL}/${eventId}/time`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ startTime, endTime, allDay }),
    });
  } catch {
    return { ok: false, message: "Could not save the new time. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, event: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: SESSION_EXPIRED };
  }

  if (response.status === 404) {
    return { ok: false, message: "This event no longer exists. Please refresh the calendar." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "The new time was rejected.");
    return { ok: false, message: `Could not save the new time: ${reason}` };
  }

  return { ok: false, message: SERVER_ERROR };
}

// Saves the title and description edited in the "Edit event" form.
// PATCH /core-service/calendar/{eventId} with { "title": "...", "description": "..." }
export async function updateCalendarEventDetails(
  eventId: number,
  title: string,
  description: string,
): Promise<SaveCalendarEventResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CALENDAR_URL}/${eventId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description }),
    });
  } catch {
    return { ok: false, message: "Could not save the event. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, event: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: SESSION_EXPIRED };
  }

  if (response.status === 404) {
    return { ok: false, message: "This event no longer exists. Please refresh the calendar." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please check the entered event.");
    return { ok: false, message: `Could not save the event: ${reason}` };
  }

  return { ok: false, message: SERVER_ERROR };
}

// Attaches one of the user's tags to an event.
// PUT /core-service/calendar/{eventId}/tags/{tagId} (no body). Adding a tag that is already attached is not an error.
export async function addTagToCalendarEvent(eventId: number, tagId: number): Promise<SaveCalendarEventResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CALENDAR_URL}/${eventId}/tags/${tagId}`, { method: "PUT" });
  } catch {
    return { ok: false, message: "Could not add the tag. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, event: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: SESSION_EXPIRED };
  }

  // 404 means either the event or the tag does not exist any more, the backend message says which one.
  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please refresh the calendar.");
    return { ok: false, message: `Could not add the tag: ${reason}` };
  }

  return { ok: false, message: SERVER_ERROR };
}

// Removes a tag from an event, the tag itself is kept.
// DELETE /core-service/calendar/{eventId}/tags/{tagId}. Removing a tag that is not attached is not an error.
export async function removeTagFromCalendarEvent(eventId: number, tagId: number): Promise<SaveCalendarEventResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CALENDAR_URL}/${eventId}/tags/${tagId}`, { method: "DELETE" });
  } catch {
    return { ok: false, message: "Could not remove the tag. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true, event: await response.json() };
  }

  if (response.status === 401) {
    return { ok: false, message: SESSION_EXPIRED };
  }

  if (response.status === 404) {
    return { ok: false, message: "This event no longer exists. Please refresh the calendar." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please refresh the calendar.");
    return { ok: false, message: `Could not remove the tag: ${reason}` };
  }

  return { ok: false, message: SERVER_ERROR };
}

export type DeleteCalendarEventResult = { ok: true } | { ok: false; message: string };

// DELETE /core-service/calendar/{eventId} deletes the event for good and answers 204 No Content.
export async function deleteCalendarEvent(eventId: number): Promise<DeleteCalendarEventResult> {
  let response: Response;
  try {
    response = await fetchApi(`${CALENDAR_URL}/${eventId}`, { method: "DELETE" });
  } catch {
    return { ok: false, message: "Could not delete the event. Is the server running?" };
  }

  if (response.ok) {
    return { ok: true };
  }

  if (response.status === 401) {
    return { ok: false, message: SESSION_EXPIRED };
  }

  if (response.status === 404) {
    return { ok: false, message: "This event no longer exists. Please refresh the calendar." };
  }

  if (response.status >= 400 && response.status < 500) {
    const reason = await readErrorMessage(response, "Please refresh the calendar.");
    return { ok: false, message: `Could not delete the event: ${reason}` };
  }

  return { ok: false, message: SERVER_ERROR };
}
