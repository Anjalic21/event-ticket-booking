
import { apiRequest } from "../api/client";

import type {
  EventsResponse,
  EventSearchFilters,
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
