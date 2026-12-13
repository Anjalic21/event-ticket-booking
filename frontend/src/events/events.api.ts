
import { apiRequest } from "../api/client";

import type {
  EventsResponse,
  EventSearchFilters,
  CreateEventInput,
  UpdateEventInput,
  AddSeatsInput,
  EventMutationResponse,
  DeleteEventResponse,
} from "../types/event";

export function listUpcomingEvents(
  token: string
): Promise<EventsResponse> {
  return apiRequest<EventsResponse>(
    "/events",
    { token }
  );
}

export function searchEvents(
  token: string,
  filters: EventSearchFilters
): Promise<EventsResponse> {
  const params = new URLSearchParams();

  const filterKeys: (keyof EventSearchFilters)[] = [
    "name",
    "venue",
    "category",
    "startDate",
    "endDate",
    "minPrice",
    "maxPrice",
  ];

  for (const key of filterKeys) {
    const value = filters[key]?.trim();

    if (value) {
      params.set(key, value);
    }
  }

  const query = params.toString();

  const path = query
    ? `/events/search?${query}`
    : "/events/search";

  return apiRequest<EventsResponse>(
    path,
    { token }
  );
}

export function createEvent(
  token: string,
  input: CreateEventInput
): Promise<EventMutationResponse> {
  return apiRequest<EventMutationResponse>(
    "/events",
    {
      method: "POST",
      token,
      body: input,
    }
  );
}

export function updateEvent(
  token: string,
  eventId: string,
  input: UpdateEventInput
): Promise<EventMutationResponse> {
  return apiRequest<EventMutationResponse>(
    `/events/${encodeURIComponent(eventId)}`,
    {
      method: "PUT",
      token,
      body: input,
    }
  );
}

export function deleteEvent(
  token: string,
  eventId: string
): Promise<DeleteEventResponse> {
  return apiRequest<DeleteEventResponse>(
    `/events/${encodeURIComponent(eventId)}`,
    {
      method: "DELETE",
      token,
    }
  );
}

export function addSeats(
  token: string,
  eventId: string,
  input: AddSeatsInput
): Promise<EventMutationResponse> {
  return apiRequest<EventMutationResponse>(
    `/events/${encodeURIComponent(eventId)}/add-seats`,
    {
      method: "POST",
      token,
      body: {
        seatCount: input.seatCount,
      },
    }
  );
}
