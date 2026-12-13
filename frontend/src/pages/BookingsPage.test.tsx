import {
  act,
  render,
  screen,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { BookingsPage } from "./BookingsPage";
import { useAuth } from "../auth/useAuth";
import { listMyBookings } from "../bookings/bookings.api";
import { ApiError } from "../api/client";

import type {
  BookingWithEvent,
  MyBookingsResponse,
} from "../types/booking";

vi.mock("../auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

vi.mock("../bookings/bookings.api", () => ({
  listMyBookings: vi.fn(),
  cancelBooking: vi.fn(),
}));

const mockUseAuth = vi.mocked(useAuth);
const mockListMyBookings = vi.mocked(listMyBookings);

const TOKEN_A = "test-token-a";
const TOKEN_B = "test-token-b";

function setAuth(token: string | null) {
  mockUseAuth.mockReturnValue({
    token,
    user: token
      ? {
          id: "user-1",
          name: "Test User",
          email: "user@example.com",
          role: "USER",
        }
      : null,
    isAuthenticated: Boolean(token),
    isLoading: false,
    sessionError: null,
    sessionExpiredMessage: null,
    login: vi.fn().mockResolvedValue(true),
    logout: vi.fn(),
    retrySession: vi.fn(),
  });
}

const confirmedBooking: BookingWithEvent = {
  id: "booking-1",
  userId: "user-1",
  eventId: "event-1",
  ticketCount: 3,
  totalPrice: "1499.97",
  bookedAt: "2026-12-12T10:00:00.000Z",
  status: "CONFIRMED",
  event: {
    id: "event-1",
    eventCode: "MUSIC001",
    name: "Summer Music Festival",
    venue: "City Arena",
    category: "Music",
    dateTime: "2040-06-15T10:00:00.000Z",
  },
};

const cancelledBooking: BookingWithEvent = {
  ...confirmedBooking,
  id: "booking-2",
  eventId: "event-2",
  ticketCount: 2,
  totalPrice: "0",
  status: "CANCELLED",
  event: {
    id: "event-2",
    eventCode: "ART001",
    name: "Art Exhibition",
    venue: "City Gallery",
    category: "Art",
    dateTime: "2040-07-15T10:00:00.000Z",
  },
};

const pastBooking: BookingWithEvent = {
  ...confirmedBooking,
  id: "booking-3",
  eventId: "event-3",
  event: {
    id: "event-3",
    eventCode: "TECH001",
    name: "Past Technology Conference",
    venue: "Tech Hub",
    category: "Technology",
    dateTime: "2020-01-01T10:00:00.000Z",
  },
};

describe("My Bookings page", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    setAuth(TOKEN_A);

    mockListMyBookings.mockResolvedValue({
      bookings: [
        confirmedBooking,
        cancelledBooking,
        pastBooking,
      ],
    });
  });

  it("renders the My Bookings heading", () => {
    render(<BookingsPage />);

    expect(
      screen.getByRole("heading", {
        name: "My Bookings",
      })
    ).toBeInTheDocument();
  });

  it("fetches booking history with the current token", () => {
    render(<BookingsPage />);

    expect(mockListMyBookings).toHaveBeenCalledTimes(1);

    expect(mockListMyBookings).toHaveBeenCalledWith(
      TOKEN_A
    );
  });

  it("does not request bookings without a token", () => {
    setAuth(null);

    render(<BookingsPage />);

    expect(mockListMyBookings).not.toHaveBeenCalled();
  });

  it("displays a loading state while bookings are fetched", () => {
    mockListMyBookings.mockReturnValue(
      new Promise<MyBookingsResponse>(() => {})
    );

    render(<BookingsPage />);

    expect(screen.getByRole("status")).toHaveTextContent(
      /loading.*bookings/i
    );
  });

  it("displays an empty booking history", async () => {
    mockListMyBookings.mockResolvedValue({
      bookings: [],
    });

    render(<BookingsPage />);

    expect(
      await screen.findByText(/no bookings yet/i)
    ).toBeInTheDocument();
  });

  it("displays confirmed and cancelled bookings", async () => {
    render(<BookingsPage />);

    const confirmed = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });

    const cancelled = screen.getByRole("article", {
      name: cancelledBooking.event.name,
    });

    expect(
      within(confirmed).getByText(/^confirmed$/i)
    ).toBeInTheDocument();

    expect(
      within(cancelled).getByText(/^cancelled$/i)
    ).toBeInTheDocument();
  });

  it("displays event information", async () => {
    render(<BookingsPage />);

    const card = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });

    expect(
      within(card).getByText("City Arena")
    ).toBeInTheDocument();

    expect(
      within(card).getByText("MUSIC001")
    ).toBeInTheDocument();

    expect(
      within(card).getByText("Music")
    ).toBeInTheDocument();

    expect(
      within(card).getByText(/2040/)
    ).toBeInTheDocument();
  });

  it("displays ticket quantity and original booking price", async () => {
    render(<BookingsPage />);

    const card = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });

    expect(
      within(card).getByText("3", { exact: true })
    ).toBeInTheDocument();

    expect(
      within(card).getByText("1499.97")
    ).toBeInTheDocument();
  });

  it("formats zero-price bookings correctly", async () => {
    render(<BookingsPage />);

    const card = await screen.findByRole("article", {
      name: cancelledBooking.event.name,
    });

    expect(
      within(card).getByText("0.00")
    ).toBeInTheDocument();
  });

  it("displays the booking date", async () => {
    render(<BookingsPage />);

    const card = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });

    expect(
      within(card).getByText(/booked on.*2026/i)
    ).toBeInTheDocument();
  });

  it("preserves the booking order returned by the backend", async () => {
    render(<BookingsPage />);

    const cards = await screen.findAllByRole("article");

    expect(cards).toHaveLength(3);

    expect(cards[0]).toHaveAccessibleName(
      confirmedBooking.event.name
    );

    expect(cards[1]).toHaveAccessibleName(
      cancelledBooking.event.name
    );

    expect(cards[2]).toHaveAccessibleName(
      pastBooking.event.name
    );
  });

  it("displays booking history API errors", async () => {
    mockListMyBookings.mockRejectedValue(
      new ApiError(500, "Unable to retrieve bookings")
    );

    render(<BookingsPage />);

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Unable to retrieve bookings");

    expect(
      screen.getByRole("button", { name: /retry/i })
    ).toBeEnabled();
  });

  it("retries a failed booking history request", async () => {
    mockListMyBookings
      .mockRejectedValueOnce(
        new ApiError(500, "Unable to retrieve bookings")
      )
      .mockResolvedValueOnce({
        bookings: [confirmedBooking],
      });

    const user = userEvent.setup();

    render(<BookingsPage />);

    await user.click(
      await screen.findByRole("button", {
        name: /retry/i,
      })
    );

    expect(
      await screen.findByRole("article", {
        name: confirmedBooking.event.name,
      })
    ).toBeInTheDocument();

    expect(mockListMyBookings).toHaveBeenCalledTimes(2);

    expect(mockListMyBookings).toHaveBeenLastCalledWith(
      TOKEN_A
    );

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();
  });

  it("identifies confirmed upcoming bookings as eligible for cancellation", async () => {
    render(<BookingsPage />);

    const card = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });

    expect(
      within(card).getByText(
        /eligible for cancellation/i
      )
    ).toBeInTheDocument();
  });

  it("identifies cancelled bookings as ineligible for cancellation", async () => {
    render(<BookingsPage />);

    const card = await screen.findByRole("article", {
      name: cancelledBooking.event.name,
    });

    expect(
      within(card).getByText(
        /booking already cancelled/i
      )
    ).toBeInTheDocument();
  });

  it("identifies past-event bookings as ineligible for cancellation", async () => {
    render(<BookingsPage />);

    const card = await screen.findByRole("article", {
      name: pastBooking.event.name,
    });

    expect(
      within(card).getByText(
        /event has already started/i
      )
    ).toBeInTheDocument();
  });

  it("ignores stale booking responses after a session change", async () => {
    let resolveOldRequest!: (
      response: MyBookingsResponse
    ) => void;

    mockListMyBookings
      .mockReturnValueOnce(
        new Promise<MyBookingsResponse>((resolve) => {
          resolveOldRequest = resolve;
        })
      )
      .mockResolvedValueOnce({
        bookings: [cancelledBooking],
      });

    const view = render(<BookingsPage />);

    setAuth(TOKEN_B);

    view.rerender(<BookingsPage />);

    expect(
      await screen.findByRole("article", {
        name: cancelledBooking.event.name,
      })
    ).toBeInTheDocument();

    await act(async () => {
      resolveOldRequest({
        bookings: [confirmedBooking],
      });
    });

    expect(
      screen.queryByRole("article", {
        name: confirmedBooking.event.name,
      })
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("article", {
        name: cancelledBooking.event.name,
      })
    ).toBeInTheDocument();

    expect(mockListMyBookings).toHaveBeenCalledTimes(2);

    expect(mockListMyBookings).toHaveBeenLastCalledWith(
      TOKEN_B
    );
  });
});
