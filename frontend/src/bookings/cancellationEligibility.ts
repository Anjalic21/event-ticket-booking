import type { BookingWithEvent } from "../types/booking";

export function getCancellationEligibility(
  booking: BookingWithEvent,
  currentTime: number
): string {
  if (booking.status === "CANCELLED") {
    return "Booking already cancelled";
  }

  const eventTime = new Date(booking.event.dateTime).getTime();

  if (!Number.isFinite(eventTime)) {
    return "Cancellation unavailable";
  }

  if (eventTime <= currentTime) {
    return "Event has already started";
  }

  return "Eligible for cancellation";
}
