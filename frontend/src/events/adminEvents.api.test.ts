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

import * as eventsApi from "./events.api";

import type {
  Event,
  CreateEventInput,
  EventMutationResponse,
  DeleteEventResponse,
} from "../types/event";

vi.mock("../api/client", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../api/client")>();

  return {
    ...actual,
    apiRequest: vi.fn(),
  };
});

const mockApiRequest = vi.mocked(apiRequest);

const TOKEN = "admin-test-token";
const EVENT_ID = "event-123";

const input: CreateEventInput = {
  eventCode: "MUSIC001",
  name: "Summer Music Festival",
  venue: "City Arena",
  category: "Music",
  dateTime: "2040-06-15T10:00:00.000Z",
  ticketPrice: 499.99,
  availableSeats: 100,
};

const event: Event = {
  ...input,
  id: EVENT_ID,
  ticketPrice: "499.99",
  createdAt: "2026-12-12T10:00:00.000Z",
  updatedAt: "2026-12-12T10:00:00.000Z",
};

type AdminEventsApi = {
  createEvent: (
    token: string,
    input: CreateEventInput
  ) => Promise<EventMutationResponse>;

  updateEvent: (
    token: string,
    eventId: string,
    input: CreateEventInput
  ) => Promise<EventMutationResponse>;

  deleteEvent: (
    token: string,
    eventId: string
  ) => Promise<DeleteEventResponse>;

  addSeats: (
    token: string,
    eventId: string,
    input: { seatCount: number }
  ) => Promise<EventMutationResponse>;
};

const api =
  eventsApi as unknown as AdminEventsApi;

beforeEach(() => {
  vi.resetAllMocks();
});

describe("Administrator event creation API", () => {
  it("creates an event using POST and the admin token", async () => {
    mockApiRequest.mockResolvedValue({
      message: "Event created successfully",
      event,
    });

    await api.createEvent(TOKEN, input);

    expect(mockApiRequest).toHaveBeenCalledTimes(1);

    expect(mockApiRequest).toHaveBeenCalledWith(
      "/events",
      {
        method: "POST",
        token: TOKEN,
        body: input,
      }
    );
  });

  it("returns the created event and success message", async () => {
    const response = {
      message: "Event created successfully",
      event,
    };

    mockApiRequest.mockResolvedValue(response);

    expect(
      await api.createEvent(TOKEN, input)
    ).toEqual(response);
  });

  it("preserves zero ticket price and zero seats", async () => {
    const freeEvent = {
      ...input,
      ticketPrice: 0,
      availableSeats: 0,
    };

    mockApiRequest.mockResolvedValue({
      message: "Event created successfully",
      event: {
        ...event,
        ticketPrice: "0",
        availableSeats: 0,
      },
    });

    await api.createEvent(TOKEN, freeEvent);

    expect(mockApiRequest).toHaveBeenCalledWith(
      "/events",
      {
        method: "POST",
        token: TOKEN,
        body: freeEvent,
      }
    );
  });

  it("propagates duplicate event code errors", async () => {
    const error = new ApiError(
      409,
      "Event code already exists"
    );

    mockApiRequest.mockRejectedValue(error);

    await expect(
      api.createEvent(TOKEN, input)
    ).rejects.toBe(error);
  });

  it("propagates event validation errors", async () => {
    const error = new ApiError(
      400,
      "Invalid event details"
    );

    mockApiRequest.mockRejectedValue(error);

    await expect(
      api.createEvent(TOKEN, input)
    ).rejects.toBe(error);
  });

  it("propagates administrator authorization errors", async () => {
    const error = new ApiError(
      403,
      "Admin access required"
    );

    mockApiRequest.mockRejectedValue(error);

    await expect(
      api.createEvent(TOKEN, input)
    ).rejects.toBe(error);
  });
});

describe("Administrator event update API", () => {
  const updatedInput = {
    ...input,
    name: "Updated Music Festival",
    ticketPrice: 599.99,
  };

  const updatedEvent = {
    ...event,
    name: updatedInput.name,
    ticketPrice: "599.99",
  };

  it("updates an event using PUT and the complete payload", async () => {
    mockApiRequest.mockResolvedValue({
      message: "Event updated successfully",
      event: updatedEvent,
    });

    await api.updateEvent(
      TOKEN,
      EVENT_ID,
      updatedInput
    );

    expect(mockApiRequest).toHaveBeenCalledTimes(1);

    expect(mockApiRequest).toHaveBeenCalledWith(
      `/events/${EVENT_ID}`,
      {
        method: "PUT",
        token: TOKEN,
        body: updatedInput,
      }
    );
  });

  it("returns the updated event and success message", async () => {
    const response = {
      message: "Event updated successfully",
      event: updatedEvent,
    };

    mockApiRequest.mockResolvedValue(response);

    expect(
      await api.updateEvent(
        TOKEN,
        EVENT_ID,
        updatedInput
      )
    ).toEqual(response);
  });

  it("encodes the event ID in the request path", async () => {
    mockApiRequest.mockResolvedValue({
      message: "Event updated successfully",
      event: updatedEvent,
    });

    await api.updateEvent(
      TOKEN,
      "event/123?test#value",
      updatedInput
    );

    expect(mockApiRequest).toHaveBeenCalledWith(
      "/events/event%2F123%3Ftest%23value",
      {
        method: "PUT",
        token: TOKEN,
        body: updatedInput,
      }
    );
  });

  it("propagates event not found errors", async () => {
    const error = new ApiError(
      404,
      "Event not found"
    );

    mockApiRequest.mockRejectedValue(error);

    await expect(
      api.updateEvent(
        TOKEN,
        EVENT_ID,
        updatedInput
      )
    ).rejects.toBe(error);
  });

  it("propagates duplicate event code errors", async () => {
    const error = new ApiError(
      409,
      "Event code already exists"
    );

    mockApiRequest.mockRejectedValue(error);

    await expect(
      api.updateEvent(
        TOKEN,
        EVENT_ID,
        updatedInput
      )
    ).rejects.toBe(error);
  });

  it("propagates inventory update conflicts", async () => {
    const error = new ApiError(
      409,
      "Cannot change available seats"
    );

    mockApiRequest.mockRejectedValue(error);

    await expect(
      api.updateEvent(
        TOKEN,
        EVENT_ID,
        updatedInput
      )
    ).rejects.toBe(error);
  });
});

describe("Administrator event deletion API", () => {
  it("deletes an event using DELETE without a request body", async () => {
    mockApiRequest.mockResolvedValue({
      message: "Event deleted successfully",
    });

    await api.deleteEvent(TOKEN, EVENT_ID);

    expect(mockApiRequest).toHaveBeenCalledTimes(1);

    expect(mockApiRequest).toHaveBeenCalledWith(
      `/events/${EVENT_ID}`,
      {
        method: "DELETE",
        token: TOKEN,
      }
    );
  });

  it("returns the deletion success message", async () => {
    const response = {
      message: "Event deleted successfully",
    };

    mockApiRequest.mockResolvedValue(response);

    expect(
      await api.deleteEvent(TOKEN, EVENT_ID)
    ).toEqual(response);
  });

  it("encodes the event ID in the deletion path", async () => {
    mockApiRequest.mockResolvedValue({
      message: "Event deleted successfully",
    });

    await api.deleteEvent(
      TOKEN,
      "event/123?test#value"
    );

    expect(mockApiRequest).toHaveBeenCalledWith(
      "/events/event%2F123%3Ftest%23value",
      {
        method: "DELETE",
        token: TOKEN,
      }
    );
  });

  it("propagates deletion conflicts for booked events", async () => {
    const error = new ApiError(
      409,
      "Cannot delete an event with existing bookings"
    );

    mockApiRequest.mockRejectedValue(error);

    await expect(
      api.deleteEvent(TOKEN, EVENT_ID)
    ).rejects.toBe(error);
  });

  it("propagates event not found errors", async () => {
    const error = new ApiError(
      404,
      "Event not found"
    );

    mockApiRequest.mockRejectedValue(error);

    await expect(
      api.deleteEvent(TOKEN, EVENT_ID)
    ).rejects.toBe(error);
  });

  it("propagates expired authentication errors", async () => {
    const error = new ApiError(
      401,
      "Invalid or expired token"
    );

    mockApiRequest.mockRejectedValue(error);

    await expect(
      api.deleteEvent(TOKEN, EVENT_ID)
    ).rejects.toBe(error);
  });
});

describe("Administrator seat addition API", () => {
  it("adds seats using POST and the correct request body", async () => {
    mockApiRequest.mockResolvedValue({
      message: "Seats added successfully",
      event: {
        ...event,
        availableSeats: 125,
      },
    });

    await api.addSeats(
      TOKEN,
      EVENT_ID,
      { seatCount: 25 }
    );

    expect(mockApiRequest).toHaveBeenCalledTimes(1);

    expect(mockApiRequest).toHaveBeenCalledWith(
      `/events/${EVENT_ID}/add-seats`,
      {
        method: "POST",
        token: TOKEN,
        body: { seatCount: 25 },
      }
    );
  });

  it("returns the updated event inventory", async () => {
    const response = {
      message: "Seats added successfully",
      event: {
        ...event,
        availableSeats: 125,
      },
    };

    mockApiRequest.mockResolvedValue(response);

    expect(
      await api.addSeats(
        TOKEN,
        EVENT_ID,
        { seatCount: 25 }
      )
    ).toEqual(response);
  });

  it("encodes the event ID in the seat addition path", async () => {
    mockApiRequest.mockResolvedValue({
      message: "Seats added successfully",
      event,
    });

    await api.addSeats(
      TOKEN,
      "event/123?test#value",
      { seatCount: 10 }
    );

    expect(mockApiRequest).toHaveBeenCalledWith(
      "/events/event%2F123%3Ftest%23value/add-seats",
      {
        method: "POST",
        token: TOKEN,
        body: { seatCount: 10 },
      }
    );
  });

  it("propagates invalid seat quantity errors", async () => {
    const error = new ApiError(
      400,
      "Invalid seat addition details"
    );

    mockApiRequest.mockRejectedValue(error);

    await expect(
      api.addSeats(
        TOKEN,
        EVENT_ID,
        { seatCount: 0 }
      )
    ).rejects.toBe(error);
  });

  it("propagates inventory capacity conflicts", async () => {
    const error = new ApiError(
      409,
      "Seat capacity limit exceeded"
    );

    mockApiRequest.mockRejectedValue(error);

    await expect(
      api.addSeats(
        TOKEN,
        EVENT_ID,
        { seatCount: 25 }
      )
    ).rejects.toBe(error);
  });

  it("propagates network failures without retrying", async () => {
    const error = new ApiError(
      0,
      "Unable to connect to the server"
    );

    mockApiRequest.mockRejectedValue(error);

    await expect(
      api.addSeats(
        TOKEN,
        EVENT_ID,
        { seatCount: 25 }
      )
    ).rejects.toBe(error);

    expect(mockApiRequest).toHaveBeenCalledTimes(1);
  });
});
