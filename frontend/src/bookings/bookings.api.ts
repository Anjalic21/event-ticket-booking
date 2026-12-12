import { apiRequest } from "../api/client";

import type {
  BookEventInput,
  BookEventResponse,
  MyBookingsResponse,
  CancelBookingResponse,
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

export async function listMyBookings(
  token: string
): Promise<MyBookingsResponse> {
  return apiRequest<MyBookingsResponse>(
    "/bookings/me",
    {
      method: "GET",
      token,
    }
  );
}

export async function cancelBooking(
  token: string,
  bookingId: string
): Promise<CancelBookingResponse> {
  return apiRequest<CancelBookingResponse>(
    `/bookings/${encodeURIComponent(bookingId)}/cancel`,
    {
      method: "POST",
      token,
    }
  );
}
