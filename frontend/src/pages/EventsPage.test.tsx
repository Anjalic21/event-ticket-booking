import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { EventsPage } from "./EventsPage";
import { listUpcomingEvents, searchEvents } from "../events/events.api";
import { bookEvent } from "../bookings/bookings.api";
import type { BookEventResponse } from "../types/booking";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import type { AuthContextValue } from "../auth/auth.context";
import type { Event } from "../types/event";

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

const TOKEN_A = "test-auth-token-a";
const TOKEN_B = "test-auth-token-b";

function setAuth(
  token: string,
  overrides: Partial<AuthContextValue> = {}
) {
  mockUseAuth.mockReturnValue({
    user: {
      id: "user-1",
      name: "Alice Johnson",
      email: "alice@example.com",
      role: "USER",
    },
    token,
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

// Deterministic future dates — far enough ahead to never be "started"
const FUTURE_DATE_1 = "2040-06-15T10:00:00.000Z";
const FUTURE_DATE_2 = "2040-07-20T14:30:00.000Z";
const FUTURE_DATE_3 = "2040-08-01T09:00:00.000Z";

// A date in the past to test "already started" controls
const PAST_DATE = "2020-01-01T10:00:00.000Z";

const eventA: Event = {
  id: "event-1",
  eventCode: "MUSIC001",
  name: "Summer Music Festival",
  venue: "City Arena",
  category: "Music",
  dateTime: FUTURE_DATE_1,
  ticketPrice: "499.99",
  availableSeats: 120,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const eventB: Event = {
  id: "event-2",
  eventCode: "TECH002",
  name: "Developer Conference",
  venue: "Tech Hub",
  category: "Technology",
  dateTime: FUTURE_DATE_2,
  ticketPrice: "1200.00",
  availableSeats: 50,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const soldOutEvent: Event = {
  id: "event-3",
  eventCode: "SPORT003",
  name: "Championship Finals",
  venue: "Grand Stadium",
  category: "Sports",
  dateTime: FUTURE_DATE_3,
  ticketPrice: "75.00",
  availableSeats: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const pastEvent: Event = {
  id: "event-4",
  eventCode: "ART004",
  name: "Art Exhibition",
  venue: "City Gallery",
  category: "Art",
  dateTime: PAST_DATE,
  ticketPrice: "25.00",
  availableSeats: 10,
  createdAt: "2019-01-01T00:00:00.000Z",
  updatedAt: "2019-01-01T00:00:00.000Z",
};

function renderEventsPage() {
  return render(<EventsPage />);
}

describe("EventsPage", () => {
  beforeEach(() => {
    setAuth(TOKEN_A);
  });

  // 1. Fetch upcoming events with the authenticated user's token
  it("fetches upcoming events using the authenticated token", async () => {
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });

    renderEventsPage();

    await waitFor(() => {
      expect(mockListUpcomingEvents).toHaveBeenCalledWith(TOKEN_A);
    });
  });

  // 2. Display an accessible loading indicator while the request is pending
  it("displays an accessible loading indicator while the request is pending", () => {
    mockListUpcomingEvents.mockReturnValue(new Promise(() => {}));

    renderEventsPage();

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/loading/i);
  });

  // 3. Render event names
  it("renders event names", async () => {
    mockListUpcomingEvents.mockResolvedValue({
      events: [eventA, eventB],
    });

    renderEventsPage();

    expect(
      await screen.findByText("Summer Music Festival")
    ).toBeInTheDocument();
    expect(screen.getByText("Developer Conference")).toBeInTheDocument();
  });

  // 4. Render event codes, categories and venues
  it("renders event codes, categories and venues", async () => {
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });

    renderEventsPage();

    await screen.findByText("Summer Music Festival");

    const card = screen
      .getByText("Summer Music Festival")
      .closest("article");
    expect(card).not.toBeNull();

    expect(screen.getByText("MUSIC001")).toBeInTheDocument();
    expect(within(card as HTMLElement).getByText("Music")).toBeInTheDocument();
    expect(screen.getByText("City Arena")).toBeInTheDocument();
  });

  // 5. Render event dates and times in a readable format
  it("renders event dates and times in a human-readable format", async () => {
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });

    renderEventsPage();

    await screen.findByText("Summer Music Festival");

    // FUTURE_DATE_1 = "2040-06-15T10:00:00.000Z"
    // The raw ISO string must not be rendered verbatim
    expect(screen.queryByText(FUTURE_DATE_1)).not.toBeInTheDocument();
    // A human-readable representation must include the year
    expect(screen.getByText(/2040/)).toBeInTheDocument();
  });

  // 6. Render ticket prices accurately with two decimal places
  //
  // Prisma serialises Decimal values as strings. The backend schema uses
  // Decimal(12,2) but JSON serialisation does not guarantee trailing zeros
  // (e.g. "499" instead of "499.00"). The component must normalise all
  // price strings to exactly two decimal places before rendering.
  it("renders a whole-number price string with two decimal places", async () => {
    mockListUpcomingEvents.mockResolvedValue({
      events: [{ ...eventA, ticketPrice: "499" }],
    });

    renderEventsPage();

    await screen.findByText("Summer Music Festival");

    expect(screen.getByText(/499\.00/)).toBeInTheDocument();
  });

  it("renders a one-decimal price string with two decimal places", async () => {
    mockListUpcomingEvents.mockResolvedValue({
      events: [{ ...eventA, ticketPrice: "499.9" }],
    });

    renderEventsPage();

    await screen.findByText("Summer Music Festival");

    expect(screen.getByText(/499\.90/)).toBeInTheDocument();
  });

  it("renders a two-decimal price string unchanged", async () => {
    mockListUpcomingEvents.mockResolvedValue({
      events: [{ ...eventA, ticketPrice: "499.99" }],
    });

    renderEventsPage();

    await screen.findByText("Summer Music Festival");

    expect(screen.getByText(/499\.99/)).toBeInTheDocument();
  });

  it("renders a zero price as 0.00 or labels the event as free", async () => {
    mockListUpcomingEvents.mockResolvedValue({
      events: [{ ...eventA, ticketPrice: "0", name: "Free Workshop" }],
    });

    renderEventsPage();

    await screen.findByText("Free Workshop");

    // Either "0.00" is displayed or the event is explicitly labelled free
    const hasPriceText = screen.queryByText(/0\.00/) !== null;
    const hasFreeLabel = screen.queryByText(/free/i) !== null;
    expect(hasPriceText || hasFreeLabel).toBe(true);
  });

  // 7. Render available seat counts
  it("renders available seat counts", async () => {
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });

    renderEventsPage();

    await screen.findByText("Summer Music Festival");

    expect(screen.getByText(/120/)).toBeInTheDocument();
  });

  // 8. Display multiple events in the order returned by the API
  it("displays multiple events in the order returned by the API", async () => {
    // The backend guarantees chronological ordering; the frontend must
    // preserve it without re-sorting.
    mockListUpcomingEvents.mockResolvedValue({
      events: [eventA, eventB],
    });

    renderEventsPage();

    await screen.findByText("Summer Music Festival");

    const cards = screen.getAllByRole("article");
    expect(cards.length).toBeGreaterThanOrEqual(2);

    // eventA (June 2040) must appear before eventB (July 2040)
    expect(cards[0]).toHaveTextContent("Summer Music Festival");
    expect(cards[1]).toHaveTextContent("Developer Conference");
  });

  // 9. Display a meaningful empty state when no upcoming events exist
  it("displays a meaningful empty state when no upcoming events exist", async () => {
    mockListUpcomingEvents.mockResolvedValue({ events: [] });

    renderEventsPage();

    expect(
      await screen.findByText(/no upcoming events/i)
    ).toBeInTheDocument();
  });

  // 10. Display an accessible error message when fetching fails
  it("displays an accessible error message when fetching fails", async () => {
    mockListUpcomingEvents.mockRejectedValue(
      new ApiError(500, "Unable to retrieve events")
    );

    renderEventsPage();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/unable to retrieve events/i);
  });

  // 11. Provide a Retry button
  it("provides a Retry button when fetching fails", async () => {
    mockListUpcomingEvents.mockRejectedValue(
      new ApiError(500, "Unable to retrieve events")
    );

    renderEventsPage();

    await screen.findByRole("alert");

    expect(
      screen.getByRole("button", { name: /retry/i })
    ).toBeInTheDocument();
  });

  // 12. Successfully reload events after clicking Retry
  it("reloads events after clicking Retry", async () => {
    const user = userEvent.setup();

    mockListUpcomingEvents
      .mockRejectedValueOnce(new ApiError(500, "Unable to retrieve events"))
      .mockResolvedValueOnce({ events: [eventA] });

    renderEventsPage();

    await screen.findByRole("alert");

    await user.click(screen.getByRole("button", { name: /retry/i }));

    expect(
      await screen.findByText("Summer Music Festival")
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // 13. Display sold-out status for events with zero seats
  it("displays sold-out status for events with zero available seats", async () => {
    mockListUpcomingEvents.mockResolvedValue({ events: [soldOutEvent] });

    renderEventsPage();

    await screen.findByText("Championship Finals");

    expect(screen.getByText(/sold.?out/i)).toBeInTheDocument();
  });

  // 14. Disable booking controls for sold-out events
  it("disables the booking control for sold-out events", async () => {
    mockListUpcomingEvents.mockResolvedValue({ events: [soldOutEvent] });

    renderEventsPage();

    await screen.findByText("Championship Finals");

    expect(
      screen.getByRole("button", { name: /book/i })
    ).toBeDisabled();
  });

  // 15. Disable booking controls for events that have already started
  it("disables the booking control for events that have already started", async () => {
    mockListUpcomingEvents.mockResolvedValue({ events: [pastEvent] });

    renderEventsPage();

    await screen.findByText("Art Exhibition");

    expect(
      screen.getByRole("button", { name: /book/i })
    ).toBeDisabled();
  });

  // 16. Available future events support ticket booking.
  it("enables the booking control for available future events", async () => {
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });

    renderEventsPage();

    await screen.findByText("Summer Music Festival");

    expect(
      screen.getByRole("button", { name: /book/i })
    ).toBeEnabled();
  });

  // 17. Correctly display zero-price events
  it("correctly displays zero-price (free) events", async () => {
    const freeEvent: Event = {
      id: "event-5",
      eventCode: "FREE005",
      name: "Community Meetup",
      venue: "Town Hall",
      category: "Community",
      dateTime: FUTURE_DATE_1,
      ticketPrice: "0.00",
      availableSeats: 200,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    mockListUpcomingEvents.mockResolvedValue({ events: [freeEvent] });

    renderEventsPage();

    await screen.findByText("Community Meetup");

    const hasPriceText = screen.queryByText(/0\.00/) !== null;
    const hasFreeLabel = screen.queryByText(/free/i) !== null;
    expect(hasPriceText || hasFreeLabel).toBe(true);
  });

  // 18. Prevent stale responses from replacing newer event data when
  // requests overlap within the same mounted component instance.
  //
  // Scenario: token changes while a first fetch is still in flight.
  // The component re-fetches with the new token. The second fetch
  // completes first. When the first (stale) fetch eventually resolves,
  // its result must be discarded.
  it("ignores a stale response when a newer fetch completes first within the same mounted component", async () => {
    let resolveStale!: (value: { events: Event[] }) => void;
    let resolveNewer!: (value: { events: Event[] }) => void;

    const stalePromise = new Promise<{ events: Event[] }>((resolve) => {
      resolveStale = resolve;
    });
    const newerPromise = new Promise<{ events: Event[] }>((resolve) => {
      resolveNewer = resolve;
    });

    // Initial render with TOKEN_A — first fetch is slow (stale)
    setAuth(TOKEN_A);
    mockListUpcomingEvents.mockReturnValueOnce(stalePromise);

    const { rerender } = renderEventsPage();

    expect(mockListUpcomingEvents).toHaveBeenCalledWith(TOKEN_A);

    // Token changes to TOKEN_B — component rerenders and issues a second fetch
    setAuth(TOKEN_B);
    mockListUpcomingEvents.mockReturnValueOnce(newerPromise);

    rerender(<EventsPage />);

    expect(mockListUpcomingEvents).toHaveBeenCalledWith(TOKEN_B);

    // The newer fetch resolves first with eventB
    await act(async () => {
      resolveNewer({ events: [eventB] });
    });

    expect(
      await screen.findByText("Developer Conference")
    ).toBeInTheDocument();

    // The stale fetch now resolves with eventA — must be ignored
    await act(async () => {
      resolveStale({ events: [eventA] });
    });

    expect(screen.getByText("Developer Conference")).toBeInTheDocument();
    expect(
      screen.queryByText("Summer Music Festival")
    ).not.toBeInTheDocument();
  });

  // 19. Safely handle pending requests when the component unmounts.
  //
  // Limitation: React Testing Library does not provide a direct way to
  // assert that setState was NOT called after unmount. This test verifies
  // that resolving a pending promise after unmount does not throw an
  // exception. In production React 18+, calling setState on an unmounted
  // component is a no-op and does not throw, so the absence of an error
  // is the observable guarantee we can make here.
  it("does not throw when a pending request resolves after the component unmounts", async () => {
    let resolveAfterUnmount!: (value: { events: Event[] }) => void;

    mockListUpcomingEvents.mockReturnValue(
      new Promise<{ events: Event[] }>((resolve) => {
        resolveAfterUnmount = resolve;
      })
    );

    const { unmount } = renderEventsPage();

    // Loading indicator must be visible before unmount
    expect(screen.getByRole("status")).toBeInTheDocument();

    unmount();

    // Resolving after unmount must not throw
    await act(async () => {
      resolveAfterUnmount({ events: [eventA] });
    });
  });
});

// ===========================================================================
// Milestone 4.2.3A — Dashboard booking dialog integration
// ===========================================================================

describe("EventsPage — booking dialog integration", () => {
  beforeEach(() => {
    setAuth(TOKEN_A);
    mockListUpcomingEvents.mockResolvedValue({
      events: [eventA, eventB, soldOutEvent, pastEvent],
    });
  });

  it("does not display a booking dialog on initial load", async () => {
    renderEventsPage();

    await screen.findByText(eventA.name);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the booking dialog for an available future event", async () => {
    const user = userEvent.setup();

    renderEventsPage();

    await screen.findByText(eventA.name);

    await user.click(
      screen.getByRole("button", {
        name: /book tickets.*summer music festival/i,
      })
    );

    expect(
      await screen.findByRole("dialog")
    ).toBeInTheDocument();
  });

  it("displays the details of the selected event", async () => {
    const user = userEvent.setup();

    renderEventsPage();

    await screen.findByText(eventB.name);

    await user.click(
      screen.getByRole("button", {
        name: /book tickets.*developer conference/i,
      })
    );

    const dialog = await screen.findByRole("dialog");

    expect(dialog).toHaveTextContent(eventB.name);
    expect(dialog).toHaveTextContent(eventB.venue);
    expect(dialog).not.toHaveTextContent(eventA.name);
  });

  it("closes the booking dialog when Cancel is clicked", async () => {
    const user = userEvent.setup();

    renderEventsPage();

    await screen.findByText(eventA.name);

    await user.click(
      screen.getByRole("button", {
        name: /book tickets.*summer music festival/i,
      })
    );

    await screen.findByRole("dialog");

    await user.click(
      screen.getByRole("button", { name: /^cancel$/i })
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("allows another event to be selected after closing the dialog", async () => {
    const user = userEvent.setup();

    renderEventsPage();

    await screen.findByText(eventA.name);

    await user.click(
      screen.getByRole("button", {
        name: /book tickets.*summer music festival/i,
      })
    );

    await screen.findByRole("dialog");

    await user.click(
      screen.getByRole("button", { name: /^cancel$/i })
    );

    await user.click(
      screen.getByRole("button", {
        name: /book tickets.*developer conference/i,
      })
    );

    const dialog = await screen.findByRole("dialog");

    expect(dialog).toHaveTextContent(eventB.name);
    expect(dialog).not.toHaveTextContent(eventA.name);
  });

  it("does not open a booking dialog for a sold-out event", async () => {
    const user = userEvent.setup();

    renderEventsPage();

    await screen.findByText(soldOutEvent.name);

    const button = screen.getByRole("button", {
      name: /book tickets.*championship finals/i,
    });

    expect(button).toBeDisabled();

    await user.click(button);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not open a booking dialog for an event that has started", async () => {
    const user = userEvent.setup();

    renderEventsPage();

    await screen.findByText(pastEvent.name);

    const button = screen.getByRole("button", {
      name: /book tickets.*art exhibition/i,
    });

    expect(button).toBeDisabled();

    await user.click(button);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("clears the selected booking event when the session changes", async () => {
    const user = userEvent.setup();

    const { rerender } = renderEventsPage();

    await screen.findByText(eventA.name);

    await user.click(
      screen.getByRole("button", {
        name: /book tickets.*summer music festival/i,
      })
    );

    await screen.findByRole("dialog");

    setAuth(TOKEN_B);

    mockListUpcomingEvents.mockResolvedValue({
      events: [eventB],
    });

    rerender(<EventsPage />);

    await screen.findByText(eventB.name);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText(eventA.name)).not.toBeInTheDocument();
  });
});

// ===========================================================================
// Milestone 4.2.3B — Booking submission and inventory refresh
// ===========================================================================

describe("EventsPage — booking submission", () => {
  const bookingResponse: BookEventResponse = {
    message: "Tickets booked successfully",
    booking: {
      id: "booking-1",
      userId: "user-1",
      eventId: eventA.id,
      ticketCount: 3,
      totalPrice: "1499.97",
      bookedAt: "2026-12-12T10:00:00.000Z",
      status: "CONFIRMED",
    },
  };

  beforeEach(() => {
    setAuth(TOKEN_A);

    mockListUpcomingEvents.mockReset();
    mockSearchEvents.mockReset();
    mockBookEvent.mockReset();

    mockListUpcomingEvents.mockResolvedValue({
      events: [eventA],
    });

    mockBookEvent.mockResolvedValue(bookingResponse);
  });

  async function openBooking() {
    const user = userEvent.setup();

    await screen.findByText(eventA.name);

    await user.click(
      screen.getByRole("button", {
        name: /book tickets.*summer music festival/i,
      })
    );

    await screen.findByRole("dialog");

    return user;
  }

  async function selectThreeTickets(
    user: ReturnType<typeof userEvent.setup>
  ) {
    const quantity = screen.getByRole("textbox", {
      name: /number of tickets/i,
    });

    await user.clear(quantity);
    await user.type(quantity, "3");
  }

  function confirmationButton() {
    return screen.getByRole("button", {
      name: /^confirm booking$/i,
    });
  }

  it("does not submit a booking when the dialog opens", async () => {
    renderEventsPage();

    await openBooking();

    expect(mockBookEvent).not.toHaveBeenCalled();
  });

  it("does not submit a booking when the dialog is cancelled", async () => {
    renderEventsPage();

    const user = await openBooking();

    await user.click(
      screen.getByRole("button", { name: /^cancel$/i })
    );

    expect(mockBookEvent).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("submits the selected quantity with the authenticated token and event ID", async () => {
    renderEventsPage();

    const user = await openBooking();

    await selectThreeTickets(user);
    await user.click(confirmationButton());

    await waitFor(() => {
      expect(mockBookEvent).toHaveBeenCalledExactlyOnceWith(
        TOKEN_A,
        eventA.id,
        { ticketCount: 3 }
      );
    });
  });

  it("displays a pending state while booking is in progress", async () => {
    mockBookEvent.mockReturnValue(new Promise(() => {}));

    renderEventsPage();

    const user = await openBooking();

    await user.click(confirmationButton());

    expect(mockBookEvent).toHaveBeenCalledTimes(1);

    expect(screen.getByRole("status")).toHaveTextContent(
      /booking/i
    );

    expect(
      screen.getByRole("button", {
        name: /^booking\.\.\.$/i,
      })
    ).toBeDisabled();
  });

  it("prevents duplicate booking requests while submitting", async () => {
    mockBookEvent.mockReturnValue(new Promise(() => {}));

    renderEventsPage();

    const user = await openBooking();

    await user.dblClick(confirmationButton());

    expect(mockBookEvent).toHaveBeenCalledTimes(1);
  });

  it("closes the booking dialog after a successful booking", async () => {
    renderEventsPage();

    const user = await openBooking();

    await user.click(confirmationButton());

    await waitFor(() => {
      expect(mockBookEvent).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("displays a success message after booking confirmation", async () => {
    renderEventsPage();

    const user = await openBooking();

    await user.click(confirmationButton());

    expect(
      await screen.findByText("Tickets booked successfully")
    ).toBeInTheDocument();
  });

  it("refreshes upcoming events and displays updated seat availability", async () => {
    mockListUpcomingEvents
      .mockResolvedValueOnce({
        events: [eventA],
      })
      .mockResolvedValueOnce({
        events: [{ ...eventA, availableSeats: 117 }],
      });

    renderEventsPage();

    const user = await openBooking();

    await selectThreeTickets(user);
    await user.click(confirmationButton());

    await waitFor(() => {
      expect(mockListUpcomingEvents).toHaveBeenCalledTimes(2);
    });

    expect(await screen.findByText("117")).toBeInTheDocument();

    expect(screen.queryByText("120")).not.toBeInTheDocument();
  });

  it("disables booking when refreshed inventory is sold out", async () => {
    mockListUpcomingEvents
      .mockResolvedValueOnce({
        events: [{ ...eventA, availableSeats: 3 }],
      })
      .mockResolvedValueOnce({
        events: [{ ...eventA, availableSeats: 0 }],
      });

    renderEventsPage();

    const user = await openBooking();

    await selectThreeTickets(user);
    await user.click(confirmationButton());

    expect(
      await screen.findByText("Sold Out")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: /book tickets.*summer music festival/i,
      })
    ).toBeDisabled();
  });

  it("refreshes the applied search instead of unapplied draft filters after booking", async () => {
    mockSearchEvents
      .mockResolvedValueOnce({
        events: [eventA],
      })
      .mockResolvedValueOnce({
        events: [{ ...eventA, availableSeats: 117 }],
      });

    renderEventsPage();

    const user = userEvent.setup();

    await screen.findByText(eventA.name);

    await user.click(
      screen.getByRole("button", {
        name: /advanced filters/i,
      })
    );

    const category = screen.getByRole("textbox", {
      name: /^category$/i,
    });

    await user.type(category, "Music");

    await user.click(
      screen.getByRole("button", {
        name: /apply filters/i,
      })
    );

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        TOKEN_A,
        { category: "Music" }
      );
    });

    await screen.findByText(eventA.name);

    await user.clear(category);
    await user.type(category, "Technology");

    await user.click(
      screen.getByRole("button", {
        name: /book tickets.*summer music festival/i,
      })
    );

    await selectThreeTickets(user);
    await user.click(confirmationButton());

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledTimes(2);
    });

    expect(mockSearchEvents).toHaveBeenLastCalledWith(
      TOKEN_A,
      { category: "Music" }
    );

    expect(mockListUpcomingEvents).toHaveBeenCalledTimes(1);

    expect(await screen.findByText("117")).toBeInTheDocument();

    expect(
      screen.getByRole("textbox", { name: /^category$/i })
    ).toHaveValue("Technology");
  });


  // Milestone 4.2.3C.1 — Booking error handling

  it("preserves the selected quantity after a validation rejection", async () => {
    mockBookEvent.mockRejectedValueOnce(
      new ApiError(400, "Invalid ticket quantity")
    );

    renderEventsPage();

    const user = await openBooking();

    await selectThreeTickets(user);
    await user.click(confirmationButton());

    expect(
      await screen.findByText("Invalid ticket quantity")
    ).toBeInTheDocument();

    expect(screen.getByRole("dialog")).toBeInTheDocument();

    expect(
      screen.getByRole("textbox", {
        name: /number of tickets/i,
      })
    ).toHaveValue("3");

    expect(confirmationButton()).toBeEnabled();

    expect(mockBookEvent).toHaveBeenCalledTimes(1);
    expect(mockListUpcomingEvents).toHaveBeenCalledTimes(1);

    expect(
      screen.queryByText("Tickets booked successfully")
    ).not.toBeInTheDocument();
  });

  it("refreshes inventory after an insufficient seats conflict", async () => {
    mockBookEvent.mockRejectedValueOnce(
      new ApiError(409, "Insufficient available seats")
    );

    mockListUpcomingEvents
      .mockResolvedValueOnce({ events: [eventA] })
      .mockResolvedValueOnce({
        events: [{ ...eventA, availableSeats: 2 }],
      });

    renderEventsPage();

    const user = await openBooking();

    await selectThreeTickets(user);
    await user.click(confirmationButton());

    expect(
      await screen.findByText("Insufficient available seats")
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(mockListUpcomingEvents).toHaveBeenCalledTimes(2);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    expect(await screen.findByText("2")).toBeInTheDocument();

    expect(mockBookEvent).toHaveBeenCalledTimes(1);

    expect(
      screen.queryByText("Tickets booked successfully")
    ).not.toBeInTheDocument();
  });

  it("refreshes events when the selected event has already started", async () => {
    mockBookEvent.mockRejectedValueOnce(
      new ApiError(409, "Event has already started")
    );

    mockListUpcomingEvents
      .mockResolvedValueOnce({ events: [eventA] })
      .mockResolvedValueOnce({ events: [] });

    renderEventsPage();

    const user = await openBooking();

    await user.click(confirmationButton());

    expect(
      await screen.findByText("Event has already started")
    ).toBeInTheDocument();

    expect(
      await screen.findByText("Nothing scheduled yet")
    ).toBeInTheDocument();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    expect(mockBookEvent).toHaveBeenCalledTimes(1);
    expect(mockListUpcomingEvents).toHaveBeenCalledTimes(2);
  });

  it("refreshes events when the selected event no longer exists", async () => {
    mockBookEvent.mockRejectedValueOnce(
      new ApiError(404, "Event not found")
    );

    mockListUpcomingEvents
      .mockResolvedValueOnce({ events: [eventA] })
      .mockResolvedValueOnce({ events: [] });

    renderEventsPage();

    const user = await openBooking();

    await user.click(confirmationButton());

    expect(
      await screen.findByText("Event not found")
    ).toBeInTheDocument();

    expect(
      await screen.findByText("Nothing scheduled yet")
    ).toBeInTheDocument();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    expect(mockBookEvent).toHaveBeenCalledTimes(1);
    expect(mockListUpcomingEvents).toHaveBeenCalledTimes(2);
  });

  it.each([
    [0, "Unable to connect to the server"],
    [500, "Unable to book tickets"],
    [201, "Invalid response from the server"],
  ])(
    "prevents immediate resubmission after an uncertain outcome (%s)",
    async (status, message) => {
      mockBookEvent.mockRejectedValueOnce(
        new ApiError(status, message)
      );

      renderEventsPage();

      const user = await openBooking();

      await selectThreeTickets(user);
      await user.click(confirmationButton());

      expect(
        await screen.findByText(/check your bookings before trying again/i)
      ).toBeInTheDocument();

      expect(screen.getByRole("dialog")).toBeInTheDocument();

      expect(
        screen.getByRole("textbox", {
          name: /number of tickets/i,
        })
      ).toHaveValue("3");

      expect(confirmationButton()).toBeDisabled();

      expect(
        screen.getByRole("button", { name: /^cancel$/i })
      ).toBeEnabled();

      await user.click(confirmationButton());

      expect(mockBookEvent).toHaveBeenCalledTimes(1);

      expect(
        screen.queryByText("Tickets booked successfully")
      ).not.toBeInTheDocument();
    }
  );

  it("refreshes the applied search after a booking conflict", async () => {
    mockBookEvent.mockRejectedValueOnce(
      new ApiError(409, "Insufficient available seats")
    );

    mockSearchEvents
      .mockResolvedValueOnce({ events: [eventA] })
      .mockResolvedValueOnce({
        events: [{ ...eventA, availableSeats: 0 }],
      });

    renderEventsPage();

    const user = userEvent.setup();

    await screen.findByText(eventA.name);

    await user.click(
      screen.getByRole("button", {
        name: /advanced filters/i,
      })
    );

    const category = screen.getByRole("textbox", {
      name: /^category$/i,
    });

    await user.type(category, "Music");

    await user.click(
      screen.getByRole("button", {
        name: /apply filters/i,
      })
    );

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledTimes(1);
    });

    await screen.findByText(eventA.name);

    await user.clear(category);
    await user.type(category, "Technology");

    await user.click(
      screen.getByRole("button", {
        name: /book tickets.*summer music festival/i,
      })
    );

    await user.click(confirmationButton());

    expect(
      await screen.findByText("Sold Out")
    ).toBeInTheDocument();

    expect(mockSearchEvents).toHaveBeenCalledTimes(2);

    expect(mockSearchEvents).toHaveBeenLastCalledWith(
      TOKEN_A,
      { category: "Music" }
    );

    expect(mockListUpcomingEvents).toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole("textbox", { name: /^category$/i })
    ).toHaveValue("Technology");

    expect(mockBookEvent).toHaveBeenCalledTimes(1);
  });



  // Milestone 4.2.3C.2 — Refresh failure and race safety

  it("preserves booking confirmation when inventory refresh fails", async () => {
    mockListUpcomingEvents
      .mockResolvedValueOnce({ events: [eventA] })
      .mockRejectedValueOnce(
        new ApiError(500, "Unable to retrieve events")
      );

    renderEventsPage();

    const user = await openBooking();

    await user.click(confirmationButton());

    expect(
      await screen.findByText("Tickets booked successfully")
    ).toBeInTheDocument();

    expect(
      await screen.findByText(/booking was successful.*refresh/i)
    ).toBeInTheDocument();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    expect(mockBookEvent).toHaveBeenCalledTimes(1);
    expect(mockListUpcomingEvents).toHaveBeenCalledTimes(2);
  });

  it("retries inventory refresh without repeating the booking", async () => {
    mockListUpcomingEvents
      .mockResolvedValueOnce({ events: [eventA] })
      .mockRejectedValueOnce(
        new ApiError(500, "Unable to retrieve events")
      )
      .mockResolvedValueOnce({
        events: [{ ...eventA, availableSeats: 117 }],
      });

    renderEventsPage();

    const user = await openBooking();

    await selectThreeTickets(user);
    await user.click(confirmationButton());

    const retry = await screen.findByRole("button", {
      name: /retry/i,
    });

    await user.click(retry);

    expect(await screen.findByText("117")).toBeInTheDocument();

    expect(
      screen.getByText("Tickets booked successfully")
    ).toBeInTheDocument();

    expect(mockBookEvent).toHaveBeenCalledTimes(1);
    expect(mockListUpcomingEvents).toHaveBeenCalledTimes(3);
  });

  it("preserves the conflict warning when inventory refresh fails", async () => {
    mockBookEvent.mockRejectedValueOnce(
      new ApiError(409, "Insufficient available seats")
    );

    mockListUpcomingEvents
      .mockResolvedValueOnce({ events: [eventA] })
      .mockRejectedValueOnce(
        new ApiError(500, "Unable to retrieve events")
      );

    renderEventsPage();

    const user = await openBooking();

    await user.click(confirmationButton());

    expect(
      await screen.findByText("Insufficient available seats")
    ).toBeInTheDocument();

    expect(
      await screen.findByRole("button", { name: /retry/i })
    ).toBeInTheDocument();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    expect(mockBookEvent).toHaveBeenCalledTimes(1);
  });

  it("does not refresh inventory after a pending booking resolves following unmount", async () => {
    let resolveBooking!: (response: BookEventResponse) => void;

    mockBookEvent.mockReturnValueOnce(
      new Promise<BookEventResponse>((resolve) => {
        resolveBooking = resolve;
      })
    );

    const view = renderEventsPage();

    const user = await openBooking();

    await user.click(confirmationButton());

    expect(mockBookEvent).toHaveBeenCalledTimes(1);

    view.unmount();

    resolveBooking(bookingResponse);

    await Promise.resolve();
    await Promise.resolve();

    expect(mockListUpcomingEvents).toHaveBeenCalledTimes(1);
    expect(mockBookEvent).toHaveBeenCalledTimes(1);
  });

  it("preserves the uncertain outcome warning when the dialog is cancelled", async () => {
    mockBookEvent.mockRejectedValueOnce(
      new ApiError(0, "Unable to connect to the server")
    );

    renderEventsPage();

    const user = await openBooking();

    await user.click(confirmationButton());

    await screen.findByText(
      /check your bookings before trying again/i
    );

    await user.click(
      screen.getByRole("button", { name: /^cancel$/i })
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    expect(
      screen.getByText(/check your bookings before trying again/i)
    ).toBeInTheDocument();

    expect(mockBookEvent).toHaveBeenCalledTimes(1);
  });



  // Pending booking session safety

  it("ignores a successful booking response from a previous session", async () => {
    let resolveBooking!: (response: BookEventResponse) => void;

    mockBookEvent.mockReturnValueOnce(
      new Promise<BookEventResponse>((resolve) => {
        resolveBooking = resolve;
      })
    );

    const view = renderEventsPage();
    const user = await openBooking();

    await user.click(confirmationButton());

    expect(mockBookEvent).toHaveBeenCalledTimes(1);

    mockListUpcomingEvents.mockResolvedValue({
      events: [eventB],
    });

    setAuth(TOKEN_B);
    view.rerender(<EventsPage />);

    expect(
      await screen.findByText(eventB.name)
    ).toBeInTheDocument();

    await act(async () => {
      resolveBooking(bookingResponse);
    });

    expect(
      screen.queryByText("Tickets booked successfully")
    ).not.toBeInTheDocument();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    expect(screen.getByText(eventB.name)).toBeInTheDocument();

    expect(mockListUpcomingEvents).toHaveBeenCalledTimes(2);

    expect(mockListUpcomingEvents).toHaveBeenLastCalledWith(
      TOKEN_B
    );

    expect(mockBookEvent).toHaveBeenCalledTimes(1);
  });

  it("ignores a rejected booking response from a previous session", async () => {
    let rejectBooking!: (reason: unknown) => void;

    mockBookEvent.mockReturnValueOnce(
      new Promise<BookEventResponse>((_, reject) => {
        rejectBooking = reject;
      })
    );

    const view = renderEventsPage();
    const user = await openBooking();

    await user.click(confirmationButton());

    expect(mockBookEvent).toHaveBeenCalledTimes(1);

    mockListUpcomingEvents.mockResolvedValue({
      events: [eventB],
    });

    setAuth(TOKEN_B);
    view.rerender(<EventsPage />);

    expect(
      await screen.findByText(eventB.name)
    ).toBeInTheDocument();

    await act(async () => {
      rejectBooking(
        new ApiError(409, "Insufficient available seats")
      );
    });

    expect(
      screen.queryByText("Insufficient available seats")
    ).not.toBeInTheDocument();

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    expect(screen.getByText(eventB.name)).toBeInTheDocument();

    expect(mockListUpcomingEvents).toHaveBeenCalledTimes(2);

    expect(mockListUpcomingEvents).toHaveBeenLastCalledWith(
      TOKEN_B
    );

    expect(mockBookEvent).toHaveBeenCalledTimes(1);
  });

  it("renders the cinematic hero banner above the discovery section and scrolls to upcoming events on Explore Events click", async () => {
    const user = userEvent.setup();
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });

    render(<EventsPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Life is better live." })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Discover Upcoming Events" })
    ).toBeInTheDocument();

    const discoverySection = document.getElementById("discover-events");
    expect(discoverySection).toBeInTheDocument();

    const scrollSpy = vi.fn();
    if (discoverySection) {
      discoverySection.scrollIntoView = scrollSpy;
    }

    await user.click(screen.getByRole("link", { name: /explore events/i }));

    expect(scrollSpy).toHaveBeenCalledTimes(1);
    expect(discoverySection).toHaveFocus();
  });
});
