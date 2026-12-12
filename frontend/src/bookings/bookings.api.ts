import { apiRequest } from "../api/client";

import type {
  BookEventInput,
  BookEventResponse,
} from "../types/booking";

export async function bookEvent(
  token: string,
  eventId: string,
  input: BookEventInput
): Promise<BookEventResponse> {
  return apiRequest<BookEventResponse>(
    `/events/${encodeURIComponent(eventId)}/book`,
    {
      method: "POST",
      token,
      body: {
        ticketCount: input.ticketCount,
      },
    }
  );
}
