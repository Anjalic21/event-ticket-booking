import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EventsPage } from "./EventsPage";
import { listUpcomingEvents, searchEvents } from "../events/events.api";
import { bookEvent } from "../bookings/bookings.api";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import type { AuthContextValue } from "../auth/auth.context";
import type { Event, EventsResponse } from "../types/event";

vi.mock("../events/events.api", () => ({
  listUpcomingEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

vi.mock("../bookings/bookings.api", () => ({
  bookEvent: vi.fn(),
}));

vi.mock("../auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockListUpcomingEvents = vi.mocked(listUpcomingEvents);
const mockSearchEvents = vi.mocked(searchEvents);
const mockBookEvent = vi.mocked(bookEvent);
const mockUseAuth = vi.mocked(useAuth);

const TOKEN = "discovery-test-token";

function setAuth(overrides: Partial<AuthContextValue> = {}) {
  mockUseAuth.mockReturnValue({
    user: {
      id: "user-1",
      name: "Alice Johnson",
      email: "alice@example.com",
      role: "USER",
    },
    token: TOKEN,
    isAuthenticated: true,
    isLoading: false,
    sessionError: null,
    sessionExpiredMessage: null,
    login: vi.fn().mockResolvedValue(true),
    logout: vi.fn(),
    retrySession: vi.fn(),
    ...overrides,
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const musicEvent: Event = {
  id: "evt-music",
  eventCode: "MUS100",
  name: "Midnight Synth Concert",
  venue: "Echo Arena",
  category: "Music",
  dateTime: "2040-06-15T18:30:00.000Z",
  ticketPrice: "499.99",
  availableSeats: 45,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const techEvent: Event = {
  id: "evt-tech",
  eventCode: "TECH200",
  name: "Frontend Summit",
  venue: "Convention Hall",
  category: "Technology",
  dateTime: "2040-07-10T09:00:00.000Z",
  ticketPrice: "1200.00",
  availableSeats: 15,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const customCategoryEvent: Event = {
  id: "evt-custom",
  eventCode: "CUL300",
  name: "Artisan Tasting",
  venue: "Harbour Loft",
  category: "Culinary",
  dateTime: "2040-08-05T19:00:00.000Z",
  ticketPrice: "85.00",
  availableSeats: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

async function waitForLoaded() {
  await waitFor(() =>
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  );
}

describe("EventsPage — Phase 5 discovery, category navigation, and advanced filters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setAuth();
    mockListUpcomingEvents.mockResolvedValue({
      events: [musicEvent, techEvent, customCategoryEvent],
    });
    mockSearchEvents.mockResolvedValue({ events: [musicEvent] });
  });

  it("renders editorial discovery headings and poster-first event cards with category artwork and fallback", async () => {
    render(<EventsPage />);
    await waitForLoaded();

    expect(screen.getByText(/make your next plan/i)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Discover Upcoming Events" })
    ).toBeInTheDocument();

    const musicCard = screen
      .getByRole("heading", { name: "Midnight Synth Concert" })
      .closest("article");
    const customCard = screen
      .getByRole("heading", { name: "Artisan Tasting" })
      .closest("article");

    expect(musicCard).not.toBeNull();
    expect(customCard).not.toBeNull();

    const musicPoster = musicCard!.querySelector("img");
    const customPoster = customCard!.querySelector("img");
    expect(musicPoster).toBeInTheDocument();
    expect(customPoster).toBeInTheDocument();
    expect(musicPoster!.getAttribute("src")).not.toBe(
      customPoster!.getAttribute("src")
    );
    expect(within(customCard!).getByText("Culinary")).toBeInTheDocument();
    expect(within(customCard!).getByText("Sold Out")).toBeInTheDocument();
  });

  it("hides advanced filter inputs from DOM and keyboard focus until expanded", async () => {
    const user = userEvent.setup();
    render(<EventsPage />);
    await waitForLoaded();

    const toggle = screen.getByRole("button", { name: /advanced filters/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    expect(screen.queryByLabelText(/venue/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/category/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/start date/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/minimum price/i)).not.toBeInTheDocument();

    await user.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByLabelText(/venue/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/category/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/start date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/minimum price/i)).toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByLabelText(/venue/i)).not.toBeInTheDocument();
  });

  it("filters events via searchEvents when selecting category tiles and avoids duplicate requests for the active tile", async () => {
    const user = userEvent.setup();
    render(<EventsPage />);
    await waitForLoaded();

    const musicTile = screen.getByRole("button", { name: /^music$/i });
    await user.click(musicTile);

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(TOKEN, {
        category: "Music",
      });
    });

    expect(musicTile).toHaveAttribute("aria-pressed", "true");

    // Clicking the already active category tile must not trigger a duplicate request
    await user.click(musicTile);
    expect(mockSearchEvents).toHaveBeenCalledTimes(1);

    mockSearchEvents.mockResolvedValueOnce({ events: [techEvent] });
    const techTile = screen.getByRole("button", { name: /^technology$/i });
    await user.click(techTile);

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(TOKEN, {
        category: "Technology",
      });
    });

    // All Events clears the category filter back to listUpcomingEvents when no other filters are applied
    await user.click(screen.getByRole("button", { name: /^all events$/i }));

    await waitFor(() => {
      expect(mockListUpcomingEvents).toHaveBeenCalledTimes(2);
    });
  });

  it("preserves applied filters when switching categories and excludes unapplied draft edits", async () => {
    const user = userEvent.setup();
    render(<EventsPage />);
    await waitForLoaded();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Summit");
    await user.click(screen.getByRole("button", { name: /advanced filters/i }));
    await user.type(screen.getByLabelText(/venue/i), "Convention");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(TOKEN, {
        name: "Summit",
        venue: "Convention",
      });
    });

    // Type an unapplied invalid draft price without clicking Apply Filters
    await user.type(screen.getByLabelText(/minimum price/i), "invalid");

    // Selecting Technology preserves the applied Name & Venue without submitting the unapplied draft
    mockSearchEvents.mockResolvedValueOnce({ events: [techEvent] });
    await user.click(screen.getByRole("button", { name: /^technology$/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenLastCalledWith(TOKEN, {
        name: "Summit",
        venue: "Convention",
        category: "Technology",
      });
    });

    // Synchronizes the Category input and clears unapplied draft errors
    expect(screen.getByLabelText(/category/i)).toHaveValue("Technology");
    expect(screen.getByLabelText(/minimum price/i)).toHaveValue("");

    // Selecting All Events preserves applied Name & Venue while clearing Category
    mockSearchEvents.mockResolvedValueOnce({ events: [techEvent] });
    await user.click(screen.getByRole("button", { name: /^all events$/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenLastCalledWith(TOKEN, {
        name: "Summit",
        venue: "Convention",
      });
    });
  });

  it("keeps manual category aliases verbatim for backend queries and resets category selection on Clear Filters", async () => {
    const user = userEvent.setup();
    render(<EventsPage />);
    await waitForLoaded();

    await user.click(screen.getByRole("button", { name: /advanced filters/i }));
    await user.type(screen.getByLabelText(/category/i), "Concert");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(TOKEN, {
        category: "Concert",
      });
    });

    expect(
      screen.getByRole("button", { name: /^music$/i })
    ).toHaveAttribute("aria-pressed", "false");

    await user.click(screen.getByRole("button", { name: /clear filters/i }));

    await waitFor(() => {
      expect(mockListUpcomingEvents).toHaveBeenCalledTimes(2);
    });
    expect(
      screen.getByRole("button", { name: /^all events$/i })
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText(/category/i)).toHaveValue("");
  });

  it("ignores stale category search responses and supports retry after a failed category search", async () => {
    const user = userEvent.setup();
    render(<EventsPage />);
    await waitForLoaded();

    const slowMusic = deferred<EventsResponse>();
    const fastTech = deferred<EventsResponse>();

    mockSearchEvents
      .mockReturnValueOnce(slowMusic.promise)
      .mockReturnValueOnce(fastTech.promise);

    await user.click(screen.getByRole("button", { name: /^music$/i }));
    await user.click(screen.getByRole("button", { name: /^technology$/i }));

    await act(async () => {
      fastTech.resolve({ events: [techEvent] });
    });

    await waitFor(() => {
      expect(screen.getByText("Frontend Summit")).toBeInTheDocument();
    });

    await act(async () => {
      slowMusic.resolve({ events: [musicEvent] });
    });

    expect(screen.getByText("Frontend Summit")).toBeInTheDocument();
    expect(
      screen.queryByText("Midnight Synth Concert")
    ).not.toBeInTheDocument();

    mockSearchEvents.mockRejectedValueOnce(new ApiError(500, "Search failed"));
    await user.click(screen.getByRole("button", { name: /^sports$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Search failed"
    );

    mockSearchEvents.mockResolvedValueOnce({ events: [] });
    await user.click(screen.getByRole("button", { name: /retry/i }));

    await waitForLoaded();
    expect(screen.getByText(/no results found/i)).toBeInTheDocument();
  });

  it("disables category navigation while a booking submission is pending", async () => {
    const user = userEvent.setup();
    const pendingBooking = deferred<never>();
    mockBookEvent.mockReturnValueOnce(pendingBooking.promise);

    render(<EventsPage />);
    await waitForLoaded();

    await user.click(
      screen.getByRole("button", {
        name: "Book tickets — Midnight Synth Concert",
      })
    );

    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    const techTile = screen.getByRole("button", { name: /^technology$/i });
    expect(techTile).toBeDisabled();
    expect(mockSearchEvents).not.toHaveBeenCalled();

    await act(async () => {
      pendingBooking.reject(new ApiError(409, "Insufficient available seats"));
    });
  });
});
