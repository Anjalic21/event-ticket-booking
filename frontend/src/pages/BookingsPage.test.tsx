import {
  act,
  fireEvent,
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
import { listMyBookings, cancelBooking } from "../bookings/bookings.api";
import { ApiError } from "../api/client";

import type {
  BookingWithEvent,
  MyBookingsResponse,
  CancelBookingResponse,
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

describe("My Bookings page — cancellation", () => {
  const mockCancelBooking = vi.mocked(cancelBooking);

  const cancellationResponse: CancelBookingResponse = {
    message: "Booking cancelled successfully",
    booking: {
      id: confirmedBooking.id,
      userId: confirmedBooking.userId,
      eventId: confirmedBooking.eventId,
      ticketCount: confirmedBooking.ticketCount,
      totalPrice: confirmedBooking.totalPrice,
      bookedAt: confirmedBooking.bookedAt,
      status: "CANCELLED",
    },
  };

  const updatedBooking: BookingWithEvent = {
    ...confirmedBooking,
    status: "CANCELLED",
  };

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

    mockCancelBooking.mockResolvedValue(
      cancellationResponse
    );
  });

  async function openCancellation() {
    const user = userEvent.setup();

    const card = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });

    await user.click(
      within(card).getByRole("button", {
        name: /cancel booking/i,
      })
    );

    const dialog = await screen.findByRole("dialog", {
      name: /cancel booking/i,
    });

    return { user, dialog };
  }

  function confirmButton(dialog: HTMLElement) {
    return within(dialog).getByRole("button", {
      name: /^confirm cancellation$/i,
    });
  }

  it("enables cancellation for confirmed upcoming bookings", async () => {
    render(<BookingsPage />);

    const card = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });

    expect(
      within(card).getByRole("button", {
        name: /cancel booking/i,
      })
    ).toBeEnabled();
  });

  it("does not offer cancellation for already cancelled bookings", async () => {
    render(<BookingsPage />);

    const card = await screen.findByRole("article", {
      name: cancelledBooking.event.name,
    });

    expect(
      within(card).queryByRole("button", {
        name: /cancel booking/i,
      })
    ).not.toBeInTheDocument();
  });

  it("does not offer cancellation for past events", async () => {
    render(<BookingsPage />);

    const card = await screen.findByRole("article", {
      name: pastBooking.event.name,
    });

    expect(
      within(card).queryByRole("button", {
        name: /cancel booking/i,
      })
    ).not.toBeInTheDocument();
  });

  it("opens a confirmation dialog with booking details", async () => {
    render(<BookingsPage />);

    const { dialog } = await openCancellation();

    expect(dialog).toHaveAttribute(
      "aria-modal",
      "true"
    );

    expect(dialog).toHaveTextContent(
      confirmedBooking.event.name
    );

    expect(dialog).toHaveTextContent(/3 tickets/i);

    expect(mockCancelBooking).not.toHaveBeenCalled();
  });

  it("dismisses confirmation without cancelling the booking", async () => {
    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(
      within(dialog).getByRole("button", {
        name: /keep booking/i,
      })
    );

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();

    expect(mockCancelBooking).not.toHaveBeenCalled();
  });

  it("dismisses the confirmation dialog with Escape", async () => {
    render(<BookingsPage />);

    const { user } = await openCancellation();

    await user.keyboard("{Escape}");

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();

    expect(mockCancelBooking).not.toHaveBeenCalled();
  });

  it("submits cancellation using the current token and booking ID", async () => {
    mockListMyBookings
      .mockResolvedValueOnce({
        bookings: [confirmedBooking],
      })
      .mockResolvedValueOnce({
        bookings: [updatedBooking],
      });

    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(confirmButton(dialog));

    expect(mockCancelBooking).toHaveBeenCalledTimes(1);

    expect(mockCancelBooking).toHaveBeenCalledWith(
      TOKEN_A,
      confirmedBooking.id
    );
  });

  it("prevents duplicate cancellation submissions while pending", async () => {
    mockCancelBooking.mockReturnValue(
      new Promise<CancelBookingResponse>(() => {})
    );

    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.dblClick(confirmButton(dialog));

    expect(mockCancelBooking).toHaveBeenCalledTimes(1);

    expect(
      within(dialog).getByRole("button", {
        name: /cancelling/i,
      })
    ).toBeDisabled();

    expect(
      within(dialog).getByRole("button", {
        name: /keep booking/i,
      })
    ).toBeDisabled();

    expect(
      within(dialog).getByRole("status")
    ).toHaveTextContent(/cancelling/i);
  });

  it("does not dismiss the dialog while cancellation is pending", async () => {
    mockCancelBooking.mockReturnValue(
      new Promise<CancelBookingResponse>(() => {})
    );

    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(confirmButton(dialog));
    await user.keyboard("{Escape}");

    expect(dialog).toBeInTheDocument();

    expect(mockCancelBooking).toHaveBeenCalledTimes(1);
  });

  it("updates booking status and displays cancellation success", async () => {
    mockListMyBookings
      .mockResolvedValueOnce({
        bookings: [confirmedBooking],
      })
      .mockResolvedValueOnce({
        bookings: [updatedBooking],
      });

    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(confirmButton(dialog));

    expect(
      await screen.findByText(
        "Booking cancelled successfully"
      )
    ).toBeInTheDocument();

    const card = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });

    expect(
      within(card).getByText(/^cancelled$/i)
    ).toBeInTheDocument();

    expect(
      within(card).queryByRole("button", {
        name: /cancel booking/i,
      })
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();
  });

  it("refreshes booking history after successful cancellation", async () => {
    mockListMyBookings
      .mockResolvedValueOnce({
        bookings: [confirmedBooking],
      })
      .mockResolvedValueOnce({
        bookings: [updatedBooking],
      });

    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(confirmButton(dialog));

    await screen.findByText(
      "Booking cancelled successfully"
    );

    expect(mockListMyBookings).toHaveBeenCalledTimes(2);

    expect(mockListMyBookings).toHaveBeenLastCalledWith(
      TOKEN_A
    );

    expect(mockCancelBooking).toHaveBeenCalledTimes(1);
  });

  it("updates summary counts after successful cancellation", async () => {
    mockListMyBookings
      .mockResolvedValueOnce({
        bookings: [confirmedBooking],
      })
      .mockResolvedValueOnce({
        bookings: [updatedBooking],
      });

    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(confirmButton(dialog));

    await screen.findByText(
      "Booking cancelled successfully"
    );

    const confirmedSummary =
      screen.getByText("Confirmed bookings").parentElement!;

    const cancelledSummary =
      screen.getByText("Cancelled bookings").parentElement!;

    expect(
      within(confirmedSummary).getByText("0")
    ).toBeInTheDocument();

    expect(
      within(cancelledSummary).getByText("1")
    ).toBeInTheDocument();
  });

  it("preserves the original ticket quantity and price after cancellation", async () => {
    mockListMyBookings
      .mockResolvedValueOnce({
        bookings: [confirmedBooking],
      })
      .mockResolvedValueOnce({
        bookings: [updatedBooking],
      });

    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(confirmButton(dialog));

    await screen.findByText(
      "Booking cancelled successfully"
    );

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

  it("reconciles booking history after a cancellation conflict", async () => {
    mockCancelBooking.mockRejectedValue(
      new ApiError(409, "Booking is already cancelled")
    );

    mockListMyBookings
      .mockResolvedValueOnce({
        bookings: [confirmedBooking],
      })
      .mockResolvedValueOnce({
        bookings: [updatedBooking],
      });

    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(confirmButton(dialog));

    expect(
      await screen.findByText("Booking is already cancelled")
    ).toBeInTheDocument();

    const card = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });

    expect(
      within(card).getByText(/^cancelled$/i)
    ).toBeInTheDocument();

    expect(mockListMyBookings).toHaveBeenCalledTimes(2);

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();
  });

  it.each([
    [0, "Unable to connect to the server"],
    [500, "Unable to cancel booking"],
    [200, "Invalid response from the server"],
  ])(
    "handles uncertain cancellation outcome for API status %i",
    async (status, message) => {
      mockCancelBooking.mockRejectedValue(
        new ApiError(status, message)
      );

      render(<BookingsPage />);

      const { user, dialog } = await openCancellation();

      await user.click(confirmButton(dialog));

      expect(
        await within(dialog).findByRole("alert")
      ).toHaveTextContent(/outcome is uncertain/i);

      expect(confirmButton(dialog)).toBeDisabled();

      expect(
        within(dialog).getByRole("button", {
          name: /keep booking/i,
        })
      ).toBeEnabled();

      await user.click(confirmButton(dialog));

      expect(mockCancelBooking).toHaveBeenCalledTimes(1);

      expect(
        screen.queryByText("Booking cancelled successfully")
      ).not.toBeInTheDocument();
    }
  );

  it("preserves successful cancellation when history refresh fails", async () => {
    mockListMyBookings
      .mockResolvedValueOnce({
        bookings: [confirmedBooking],
      })
      .mockRejectedValueOnce(
        new ApiError(500, "Unable to retrieve bookings")
      );

    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(confirmButton(dialog));

    expect(
      await screen.findByText(
        "Booking cancelled successfully"
      )
    ).toBeInTheDocument();

    expect(
      await screen.findByText(
        /cancellation was successful.*refresh/i
      )
    ).toBeInTheDocument();

    expect(mockCancelBooking).toHaveBeenCalledTimes(1);
  });

  it("ignores pending cancellation responses after a session change", async () => {
    let resolveCancellation!: (
      response: CancelBookingResponse
    ) => void;

    mockCancelBooking.mockReturnValue(
      new Promise<CancelBookingResponse>((resolve) => {
        resolveCancellation = resolve;
      })
    );

    mockListMyBookings
      .mockResolvedValueOnce({
        bookings: [confirmedBooking],
      })
      .mockResolvedValueOnce({
        bookings: [cancelledBooking],
      });

    const view = render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(confirmButton(dialog));

    setAuth(TOKEN_B);

    view.rerender(<BookingsPage />);

    await screen.findByRole("article", {
      name: cancelledBooking.event.name,
    });

    await act(async () => {
      resolveCancellation(cancellationResponse);
    });

    expect(
      screen.queryByText("Booking cancelled successfully")
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("article", {
        name: confirmedBooking.event.name,
      })
    ).not.toBeInTheDocument();

    expect(mockListMyBookings).toHaveBeenCalledTimes(2);

    expect(mockListMyBookings).toHaveBeenLastCalledWith(
      TOKEN_B
    );

    expect(mockCancelBooking).toHaveBeenCalledTimes(1);
  });

  it("renders the Eventora digital ticket wallet header, category artwork, and empty-state Explore Events link", async () => {
    mockListMyBookings
      .mockResolvedValueOnce({ bookings: [confirmedBooking] })
      .mockResolvedValueOnce({ bookings: [] });

    const { rerender } = render(<BookingsPage />);

    expect(screen.getByText("YOUR EXPERIENCES")).toBeInTheDocument();
    expect(
      screen.getByText(/your next unforgettable moments, all in one place\./i)
    ).toBeInTheDocument();

    const ticket = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });
    const poster = ticket.querySelector("img");
    expect(poster).toBeInTheDocument();
    expect(poster).toHaveAttribute("alt", "");
    expect(poster).toHaveAttribute("aria-hidden", "true");

    setAuth(TOKEN_B);
    rerender(<BookingsPage />);

    const exploreLink = await screen.findByRole("link", {
      name: /explore events/i,
    });
    expect(exploreLink).toHaveAttribute("href", "/");
  });

  it("displays an error recovery state when the booking history payload is malformed", async () => {
    mockListMyBookings.mockResolvedValueOnce({
      bookings: null,
    } as unknown as MyBookingsResponse);

    render(<BookingsPage />);

    expect(
      await screen.findByText("Invalid booking history response")
    ).toBeInTheDocument();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });

  it("reconciles booking history automatically when closing the dialog after an uncertain outcome", async () => {
    mockCancelBooking.mockRejectedValueOnce(
      new ApiError(500, "Unable to cancel booking")
    );

    mockListMyBookings
      .mockResolvedValueOnce({
        bookings: [confirmedBooking],
      })
      .mockResolvedValueOnce({
        bookings: [updatedBooking],
      });

    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(confirmButton(dialog));

    expect(
      await within(dialog).findByRole("alert")
    ).toHaveTextContent(/outcome is uncertain/i);

    await user.click(
      within(dialog).getByRole("button", { name: /keep booking/i })
    );

    expect(mockListMyBookings).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const card = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });
    expect(
      within(card).getByText(/^cancelled$/i)
    ).toBeInTheDocument();
  });

  it("treats malformed cancellation success payloads as uncertain rather than confirmed", async () => {
    mockCancelBooking.mockResolvedValueOnce({
      message: "OK",
      booking: {
        ...updatedBooking,
        id: "unexpected-booking-id",
      },
    } as unknown as CancelBookingResponse);

    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(confirmButton(dialog));

    expect(
      await within(dialog).findByRole("alert")
    ).toHaveTextContent(/outcome is uncertain/i);
    expect(confirmButton(dialog)).toBeDisabled();
    expect(
      screen.queryByText("Booking cancelled successfully")
    ).not.toBeInTheDocument();
  });

  it("blocks cancellation when the event starts while the confirmation dialog remains open", async () => {
    vi.useFakeTimers();

    try {
      vi.setSystemTime(new Date("2040-06-15T09:59:59.500Z"));
      mockListMyBookings.mockResolvedValueOnce({
        bookings: [confirmedBooking],
      });

      render(<BookingsPage />);

      await act(async () => {
        await Promise.resolve();
      });

      const card = screen.getByRole("article", {
        name: confirmedBooking.event.name,
      });

      fireEvent.click(
        within(card).getByRole("button", { name: /cancel booking/i })
      );

      const dialog = screen.getByRole("dialog", {
        name: /cancel booking/i,
      });

      vi.setSystemTime(new Date("2040-06-15T10:00:00.000Z"));
      fireEvent.click(confirmButton(dialog));

      expect(mockCancelBooking).not.toHaveBeenCalled();
      expect(within(dialog).getByRole("alert")).toHaveTextContent(
        "This booking is no longer eligible for cancellation."
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("restores focus to the original Cancel Booking trigger after dismissing with Keep Booking", async () => {
    const user = userEvent.setup();

    render(<BookingsPage />);

    const card = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });
    const cancelTrigger = within(card).getByRole("button", {
      name: /cancel booking/i,
    });

    cancelTrigger.focus();
    expect(cancelTrigger).toHaveFocus();

    await user.click(cancelTrigger);

    const dialog = await screen.findByRole("dialog", {
      name: /cancel booking/i,
    });
    expect(within(dialog).getByRole("button", { name: /keep booking/i })).toHaveFocus();

    await user.click(
      within(dialog).getByRole("button", { name: /keep booking/i })
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cancelTrigger).toBeEnabled();
    expect(cancelTrigger).toHaveFocus();
    expect(mockCancelBooking).not.toHaveBeenCalled();
    expect(
      within(card).getByText(/^confirmed$/i)
    ).toBeInTheDocument();
  });

  it("restores focus to the original Cancel Booking trigger after dismissing with Escape", async () => {
    const user = userEvent.setup();

    render(<BookingsPage />);

    const card = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });
    const cancelTrigger = within(card).getByRole("button", {
      name: /cancel booking/i,
    });

    cancelTrigger.focus();
    expect(cancelTrigger).toHaveFocus();

    await user.click(cancelTrigger);

    const dialog = await screen.findByRole("dialog", {
      name: /cancel booking/i,
    });
    expect(within(dialog).getByRole("button", { name: /keep booking/i })).toHaveFocus();

    await user.keyboard("{Escape}");

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(cancelTrigger).toBeEnabled();
    expect(cancelTrigger).toHaveFocus();
    expect(mockCancelBooking).not.toHaveBeenCalled();
    expect(
      within(card).getByText(/^confirmed$/i)
    ).toBeInTheDocument();
  });

  it("does not leave stale focus errors when confirmed cancellation removes the trigger button", async () => {
    mockListMyBookings
      .mockResolvedValueOnce({
        bookings: [confirmedBooking],
      })
      .mockResolvedValueOnce({
        bookings: [updatedBooking],
      });

    render(<BookingsPage />);

    const { user, dialog } = await openCancellation();

    await user.click(confirmButton(dialog));

    expect(
      await screen.findByText("Booking cancelled successfully")
    ).toBeInTheDocument();

    const card = await screen.findByRole("article", {
      name: confirmedBooking.event.name,
    });
    expect(
      within(card).queryByRole("button", { name: /cancel booking/i })
    ).not.toBeInTheDocument();
  });
});
