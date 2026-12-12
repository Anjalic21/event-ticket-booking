import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  apiRequest,
  ApiError,
} from "../api/client";

import { bookEvent } from "./bookings.api";

import type {
  BookEventResponse,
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
const eventId = "event-123";

const response: BookEventResponse = {
  message: "Tickets booked successfully",
  booking: {
    id: "booking-123",
    userId: "user-123",
    eventId,
    ticketCount: 3,
    totalPrice: "1499.97",
    bookedAt: "2030-01-01T12:00:00.000Z",
    status: "CONFIRMED",
  },
};

describe("booking API", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    vi.mocked(apiRequest).mockResolvedValue(
      response
    );
  });

  it("calls the event-specific booking endpoint", async () => {
    await bookEvent(token, eventId, {
      ticketCount: 3,
    });

    expect(apiRequest).toHaveBeenCalledTimes(1);

    expect(apiRequest).toHaveBeenCalledWith(
      "/events/event-123/book",
      expect.any(Object)
    );
  });

  it("uses HTTP POST", async () => {
    await bookEvent(token, eventId, {
      ticketCount: 3,
    });

    expect(apiRequest).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        method: "POST",
      })
    );
  });

  it("passes the authentication token", async () => {
    await bookEvent(token, eventId, {
      ticketCount: 3,
    });

    expect(apiRequest).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ token })
    );
  });

  it("sends the exact booking request body", async () => {
    await bookEvent(token, eventId, {
      ticketCount: 3,
    });

    expect(apiRequest).toHaveBeenCalledWith(
      "/events/event-123/book",
      {
        method: "POST",
        token,
        body: {
          ticketCount: 3,
        },
      }
    );
  });

  it("supports booking one ticket", async () => {
    const singleTicketResponse: BookEventResponse = {
      ...response,
      booking: {
        ...response.booking,
        ticketCount: 1,
        totalPrice: "499.99",
      },
    };

    vi.mocked(apiRequest).mockResolvedValue(
      singleTicketResponse
    );

    const result = await bookEvent(
      token,
      eventId,
      { ticketCount: 1 }
    );

    expect(apiRequest).toHaveBeenCalledWith(
      "/events/event-123/book",
      {
        method: "POST",
        token,
        body: { ticketCount: 1 },
      }
    );

    expect(result).toEqual(singleTicketResponse);
  });

  it("supports booking multiple tickets", async () => {
    const result = await bookEvent(
      token,
      eventId,
      { ticketCount: 3 }
    );

    expect(result.booking.ticketCount).toBe(3);

    expect(apiRequest).toHaveBeenCalledWith(
      "/events/event-123/book",
      {
        method: "POST",
        token,
        body: { ticketCount: 3 },
      }
    );
  });

  it("returns the backend booking response", async () => {
    const result = await bookEvent(
      token,
      eventId,
      { ticketCount: 3 }
    );

    expect(result).toEqual(response);
  });

  it("preserves decimal total prices as strings", async () => {
    const result = await bookEvent(
      token,
      eventId,
      { ticketCount: 3 }
    );

    expect(result.booking.totalPrice).toBe(
      "1499.97"
    );

    expect(typeof result.booking.totalPrice).toBe(
      "string"
    );
  });

  it("preserves booking identifiers and metadata", async () => {
    const result = await bookEvent(
      token,
      eventId,
      { ticketCount: 3 }
    );

    expect(result.booking).toMatchObject({
      id: "booking-123",
      userId: "user-123",
      eventId,
      status: "CONFIRMED",
      bookedAt: "2030-01-01T12:00:00.000Z",
    });
  });

  it("encodes event identifiers as path segments", async () => {
    await bookEvent(
      token,
      "event/a?b#c",
      { ticketCount: 1 }
    );

    expect(apiRequest).toHaveBeenCalledWith(
      "/events/event%2Fa%3Fb%23c/book",
      {
        method: "POST",
        token,
        body: { ticketCount: 1 },
      }
    );
  });

  it("preserves zero-price bookings", async () => {
    const freeBookingResponse: BookEventResponse = {
      ...response,
      booking: {
        ...response.booking,
        ticketCount: 1,
        totalPrice: "0",
      },
    };

    vi.mocked(apiRequest).mockResolvedValue(
      freeBookingResponse
    );

    const result = await bookEvent(
      token,
      eventId,
      { ticketCount: 1 }
    );

    expect(result.booking.totalPrice).toBe("0");
  });

  it.each([
    [400, "Invalid booking details"],
    [400, "Booking total exceeds the supported price limit"],
    [401, "Invalid or expired token"],
    [404, "Event not found"],
    [409, "Insufficient available seats"],
    [409, "Cannot book an event that has already started"],
    [500, "Unable to book tickets"],
    [0, "Unable to connect to the server"],
  ])(
    "propagates API error %i: %s",
    async (status, message) => {
      const error = new ApiError(
        status,
        message
      );

      vi.mocked(apiRequest).mockRejectedValue(
        error
      );

      await expect(
        bookEvent(token, eventId, {
          ticketCount: 3,
        })
      ).rejects.toBe(error);
    }
  );
});
