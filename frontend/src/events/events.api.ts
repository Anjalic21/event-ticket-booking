
import type {
  EventsResponse,
  EventSearchFilters,
} from "../types/event";

export async function listUpcomingEvents(
  _token: string
): Promise<EventsResponse> {
  throw new Error("Not implemented");
}

export async function searchEvents(
  _token: string,
  _filters: EventSearchFilters
): Promise<EventsResponse> {
  throw new Error("Not implemented");
}
