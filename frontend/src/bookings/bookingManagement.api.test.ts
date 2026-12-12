import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { apiRequest, ApiError } from "../api/client";

import * as bookingsApi from "./bookings.api";

import type {
  BookingWithEvent,
  MyBookingsResponse,
  CancelBookingResponse,
} from "../types/booking";

vi.mock("../api/client", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../api/client")>();

  return {
    ...actual,
    apiRequest: vi.fn(),
  };
});

const token = "test-auth-token";
const bookingId = "booking-123";

const confirmedBooking: BookingWithEvent = {
  id: bookingId,
  userId: "user-123",
  eventId: "event-123",
  ticketCount: 3,
  totalPrice: "1499.97",
  bookedAt: "2030-01-01T12:00:00.000Z",
  status: "CONFIRMED",
  event: {
    id: "event-123",
    eventCode: "MUSIC001",
    name: "Demo Music Festival",
    venue: "Delhi Arena",
    category: "Music",
    dateTime: "2040-06-15T10:00:00.000Z",
  },
};

const cancelledBooking: BookingWithEvent = {
  ...confirmedBooking,
  id: "booking-456",
  status: "CANCELLED",
};

const historyResponse: MyBookingsResponse = {
  bookings: [
    confirmedBooking,
    cancelledBooking,
  ],
};

const cancellationResponse: CancelBookingResponse = {
  message: "Booking cancelled successfully",
  booking: {
    id: bookingId,
    userId: "user-123",
    eventId: "event-123",
    ticketCount: 3,
    totalPrice: "1499.97",
    bookedAt: "2030-01-01T12:00:00.000Z",
    status: "CANCELLED",
  },
};

describe("booking history API", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    vi.mocked(apiRequest).mockResolvedValue(
      historyResponse
    );
  });

  it("calls the authenticated booking history endpoint", async () => {
    await bookingsApi.listMyBookings(token);

    expect(apiRequest).toHaveBeenCalledTimes(1);

    expect(apiRequest).toHaveBeenCalledWith(
      "/bookings/me",
      {
        method: "GET",
        token,
      }
    );
  });

  it("returns the complete booking history response", async () => {
    const result =
      await bookingsApi.listMyBookings(token);

    expect(result).toEqual(historyResponse);
  });

  it("preserves confirmed bookings", async () => {
    const result =
      await bookingsApi.listMyBookings(token);

    expect(result.bookings[0].status).toBe(
      "CONFIRMED"
    );
  });

  it("preserves cancelled bookings", async () => {
    const result =
      await bookingsApi.listMyBookings(token);

    expect(result.bookings[1].status).toBe(
      "CANCELLED"
    );
  });

  it("preserves nested event details", async () => {
    const result =
      await bookingsApi.listMyBookings(token);

    expect(result.bookings[0].event).toEqual(
      confirmedBooking.event
    );
  });

  it("supports an empty booking history", async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      bookings: [],
    });

    const result =
      await bookingsApi.listMyBookings(token);

    expect(result.bookings).toEqual([]);
  });

  it("preserves the original decimal booking price", async () => {
    const result =
      await bookingsApi.listMyBookings(token);

    expect(result.bookings[0].totalPrice).toBe(
      "1499.97"
    );

    expect(
      typeof result.bookings[0].totalPrice
    ).toBe("string");
  });

  it("preserves the order returned by the backend", async () => {
    const result =
      await bookingsApi.listMyBookings(token);

    expect(
      result.bookings.map((booking) => booking.id)
    ).toEqual([
      "booking-123",
      "booking-456",
    ]);
  });

  it.each([
    [401, "Invalid or expired token"],
    [500, "Unable to retrieve bookings"],
    [0, "Unable to connect to the server"],
  ])(
    "propagates history API error %i: %s",
    async (status, message) => {
      const error = new ApiError(status, message);

      vi.mocked(apiRequest).mockRejectedValue(error);

      await expect(
        bookingsApi.listMyBookings(token)
      ).rejects.toBe(error);
    }
  );
});

describe("booking cancellation API", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    vi.mocked(apiRequest).mockResolvedValue(
      cancellationResponse
    );
  });

  it("calls the authenticated cancellation endpoint without a request body", async () => {
    await bookingsApi.cancelBooking(
      token,
      bookingId
    );

    expect(apiRequest).toHaveBeenCalledTimes(1);

    expect(apiRequest).toHaveBeenCalledWith(
      "/bookings/booking-123/cancel",
      {
        method: "POST",
        token,
      }
    );
  });

  it("encodes booking identifiers as path segments", async () => {
    await bookingsApi.cancelBooking(
      token,
      "booking/a?b#c"
    );

    expect(apiRequest).toHaveBeenCalledWith(
      "/bookings/booking%2Fa%3Fb%23c/cancel",
      {
        method: "POST",
        token,
      }
    );
  });

  it("returns the backend cancellation response", async () => {
    const result =
      await bookingsApi.cancelBooking(
        token,
        bookingId
      );

    expect(result).toEqual(cancellationResponse);
  });

  it("returns the cancelled booking status", async () => {
    const result =
      await bookingsApi.cancelBooking(
        token,
        bookingId
      );

    expect(result.booking.status).toBe(
      "CANCELLED"
    );
  });

  it("preserves ticket quantity and original price", async () => {
    const result =
      await bookingsApi.cancelBooking(
        token,
        bookingId
      );

    expect(result.booking.ticketCount).toBe(3);

    expect(result.booking.totalPrice).toBe(
      "1499.97"
    );
  });

  it.each([
    [401, "Invalid or expired token"],
    [403, "You can only cancel your own bookings"],
    [404, "Booking not found"],
    [409, "Booking is already cancelled"],
    [409, "Cannot cancel a booking after the event starts"],
    [409, "Restoring seats would exceed the inventory limit"],
    [500, "Unable to cancel booking"],
    [0, "Unable to connect to the server"],
  ])(
    "propagates cancellation API error %i: %s",
    async (status, message) => {
      const error = new ApiError(status, message);

      vi.mocked(apiRequest).mockRejectedValue(error);

      await expect(
        bookingsApi.cancelBooking(
          token,
          bookingId
        )
      ).rejects.toBe(error);
    }
  );
});
