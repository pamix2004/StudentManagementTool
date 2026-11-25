"use server";

import {
  addTagToCalendarEvent,
  createCalendarEvent,
  deleteCalendarEvent,
  getCalendarEvents,
  removeTagFromCalendarEvent,
  updateCalendarEventDetails,
  updateCalendarEventTime,
  type CreateCalendarEventResult,
  type DeleteCalendarEventResult,
  type GetCalendarEventsResult,
  type UpdateCalendarEventDetailsResult,
  type UpdateCalendarEventResult,
} from "@/lib/api/calendar";
import { getTags, type GetTagsResult } from "@/lib/api/tags";

// Runs on the server so the auth cookie can be read and the backend URL stays hidden from the browser.
export async function getCalendarEventsAction(start: string, end: string): Promise<GetCalendarEventsResult> {
  return getCalendarEvents(start, end);
}

// The user's tags, offered in the "New event" and "Edit event" modals.
export async function getTagsAction(): Promise<GetTagsResult> {
  return getTags();
}

export async function createCalendarEventAction(
  title: string,
  description: string,
  startTime: string,
  endTime: string,
  allDay: boolean,
  tagIds: number[],
): Promise<CreateCalendarEventResult> {
  const trimmedTitle = title.trim();
  if (trimmedTitle.length === 0) {
    return { ok: false, message: "The event needs a title." };
  }

  return createCalendarEvent(trimmedTitle, description.trim(), startTime, endTime, allDay, tagIds);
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

export async function addTagToCalendarEventAction(eventId: number, tagId: number): Promise<UpdateCalendarEventResult> {
  return addTagToCalendarEvent(eventId, tagId);
}

export async function removeTagFromCalendarEventAction(eventId: number, tagId: number): Promise<UpdateCalendarEventResult> {
  return removeTagFromCalendarEvent(eventId, tagId);
}

export async function deleteCalendarEventAction(eventId: number): Promise<DeleteCalendarEventResult> {
  return deleteCalendarEvent(eventId);
}
