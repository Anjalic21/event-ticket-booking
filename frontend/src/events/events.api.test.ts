
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { apiRequest, ApiError } from "../api/client";

import {
  listUpcomingEvents,
  searchEvents,
} from "./events.api";

import type { EventsResponse } from "../types/event";

vi.mock("../api/client", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../api/client")>();

  return {
    ...actual,
    apiRequest: vi.fn(),
  };
});

const token = "test-auth-token";

const response: EventsResponse = {
  events: [
    {
      id: "event-1",
      eventCode: "MUSIC001",
      name: "Music Festival",
      venue: "City Arena",
      category: "Music",
      dateTime: "2030-12-20T10:00:00.000Z",
      ticketPrice: "499.99",
      availableSeats: 100,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
    },
  ],
};

describe("Events API", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(apiRequest).mockResolvedValue(response);
  });

  it("fetches upcoming events using the authenticated token", async () => {
    await listUpcomingEvents(token);

    expect(apiRequest).toHaveBeenCalledWith(
      "/events",
      { token }
    );
  });

  it("returns the upcoming events response", async () => {
    const result = await listUpcomingEvents(token);

    expect(result).toEqual(response);
  });

  it("returns an empty event list when no events exist", async () => {
    vi.mocked(apiRequest).mockResolvedValue({
      events: [],
    });

    await expect(
      listUpcomingEvents(token)
    ).resolves.toEqual({
      events: [],
    });
  });

  it("searches events by name", async () => {
    await searchEvents(token, {
      name: "Music",
    });

    expect(apiRequest).toHaveBeenCalledWith(
      "/events/search?name=Music",
      { token }
    );
  });

  it("combines all supported search filters", async () => {
    const filters = {
      name: "Festival",
      venue: "City Arena",
      category: "Music",
      startDate: "2030-12-01T00:00:00.000Z",
      endDate: "2030-12-31T23:59:59.999Z",
      minPrice: "100",
      maxPrice: "999.99",
    };

    await searchEvents(token, filters);

    expect(apiRequest).toHaveBeenCalledTimes(1);

    const [path, options] =
      vi.mocked(apiRequest).mock.calls[0]!;

    const url = new URL(
      path,
      "http://localhost"
    );

    expect(url.pathname).toBe("/events/search");

    expect(
      Object.fromEntries(url.searchParams)
    ).toEqual(filters);

    expect(options).toEqual({ token });
  });

  it("correctly encodes special characters", async () => {
    await searchEvents(token, {
      name: "Rock & Roll + Jazz?",
      venue: "Hall #2",
    });

    const [path] =
      vi.mocked(apiRequest).mock.calls[0]!;

    const url = new URL(
      path,
      "http://localhost"
    );

    expect(url.searchParams.get("name")).toBe(
      "Rock & Roll + Jazz?"
    );

    expect(url.searchParams.get("venue")).toBe(
      "Hall #2"
    );
  });

  it("omits undefined and blank filters", async () => {
    await searchEvents(token, {
      name: "  Festival  ",
      venue: "",
      category: "   ",
      minPrice: undefined,
    });

    expect(apiRequest).toHaveBeenCalledWith(
      "/events/search?name=Festival",
      { token }
    );
  });

  it("preserves zero-price filters", async () => {
    await searchEvents(token, {
      minPrice: "0",
      maxPrice: "0",
    });

    const [path] =
      vi.mocked(apiRequest).mock.calls[0]!;

    const url = new URL(
      path,
      "http://localhost"
    );

    expect(url.searchParams.get("minPrice")).toBe("0");
    expect(url.searchParams.get("maxPrice")).toBe("0");
  });

  it("searches without a query string when filters are empty", async () => {
    await searchEvents(token, {});

    expect(apiRequest).toHaveBeenCalledWith(
      "/events/search",
      { token }
    );
  });

  it("returns the search response", async () => {
    const result = await searchEvents(token, {
      category: "Music",
    });

    expect(result).toEqual(response);
  });

  it("propagates authentication errors unchanged", async () => {
    const error = new ApiError(
      401,
      "Invalid or expired token"
    );

    vi.mocked(apiRequest).mockRejectedValue(error);

    await expect(
      listUpcomingEvents(token)
    ).rejects.toBe(error);
  });

  it("propagates search validation errors unchanged", async () => {
    const error = new ApiError(
      400,
      "Invalid event search filters"
    );

    vi.mocked(apiRequest).mockRejectedValue(error);

    await expect(
      searchEvents(token, {
        minPrice: "500",
        maxPrice: "100",
      })
    ).rejects.toBe(error);
  });

  it("propagates network errors unchanged", async () => {
    const error = new ApiError(
      0,
      "Unable to connect to the server"
    );

    vi.mocked(apiRequest).mockRejectedValue(error);

    await expect(
      listUpcomingEvents(token)
    ).rejects.toBe(error);
  });
});
