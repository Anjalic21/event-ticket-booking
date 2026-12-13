import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DigitalTicket } from "./DigitalTicket";
import {
  DEFAULT_EVENT_VISUAL,
  resolveEventVisuals,
} from "../events/eventVisuals";
import type { BookingWithEvent } from "../types/booking";

const FUTURE_TIME = new Date("2026-01-01T00:00:00.000Z").getTime();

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

describe("DigitalTicket", () => {
  it("renders event metadata, ticket quantity, formatted total price, and category poster", () => {
    render(
      <DigitalTicket
        booking={confirmedBooking}
        currentTime={FUTURE_TIME}
        cancellationDisabled={false}
        onCancel={vi.fn()}
      />
    );

    const ticket = screen.getByRole("article", {
      name: "Summer Music Festival",
    });

    expect(within(ticket).getByText("MUSIC001")).toBeInTheDocument();
    expect(within(ticket).getByText("Music")).toBeInTheDocument();
    expect(within(ticket).getByText("City Arena")).toBeInTheDocument();
    expect(within(ticket).getByText(/2040/)).toBeInTheDocument();
    expect(within(ticket).getByText("3", { exact: true })).toBeInTheDocument();
    expect(within(ticket).getByText("1499.97")).toBeInTheDocument();
    expect(within(ticket).getByText(/booked on.*2026/i)).toBeInTheDocument();
    expect(within(ticket).getByText(/^confirmed$/i)).toBeInTheDocument();

    const poster = ticket.querySelector("img");
    expect(poster).toBeInTheDocument();
    expect(poster).toHaveAttribute(
      "src",
      resolveEventVisuals("Music").posterSrc
    );
    expect(poster).toHaveAttribute("alt", "");
    expect(poster).toHaveAttribute("aria-hidden", "true");
  });

  it("falls back to the default poster for unknown categories while displaying the category verbatim", () => {
    const customCategoryBooking: BookingWithEvent = {
      ...confirmedBooking,
      id: "booking-custom",
      event: {
        ...confirmedBooking.event,
        eventCode: "GASTRONOMY-9",
        name: "Tasting Night",
        category: "Culinary Showcase",
      },
    };

    render(
      <DigitalTicket
        booking={customCategoryBooking}
        currentTime={FUTURE_TIME}
        cancellationDisabled={false}
        onCancel={vi.fn()}
      />
    );

    const ticket = screen.getByRole("article", { name: "Tasting Night" });
    expect(within(ticket).getByText("Culinary Showcase")).toBeInTheDocument();

    const poster = ticket.querySelector("img");
    expect(poster).toHaveAttribute("src", DEFAULT_EVENT_VISUAL.posterSrc);
  });

  it("invokes onCancel with the booking when eligible and enabled", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();

    render(
      <DigitalTicket
        booking={confirmedBooking}
        currentTime={FUTURE_TIME}
        cancellationDisabled={false}
        onCancel={onCancel}
      />
    );

    const cancelButton = screen.getByRole("button", {
      name: /cancel booking/i,
    });
    expect(cancelButton).toBeEnabled();

    await user.click(cancelButton);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledWith(confirmedBooking);
  });

  it("hides cancellation action for cancelled or started bookings and keeps cancelled text high contrast", () => {
    const { rerender } = render(
      <DigitalTicket
        booking={cancelledBooking}
        currentTime={FUTURE_TIME}
        cancellationDisabled={false}
        onCancel={vi.fn()}
      />
    );

    const cancelledTicket = screen.getByRole("article", {
      name: "Art Exhibition",
    });

    expect(within(cancelledTicket).getByText(/^cancelled$/i)).toBeInTheDocument();
    expect(within(cancelledTicket).getByText("0.00")).toBeInTheDocument();
    expect(
      within(cancelledTicket).getByText(/booking already cancelled/i)
    ).toBeInTheDocument();
    expect(
      within(cancelledTicket).queryByRole("button", { name: /cancel booking/i })
    ).not.toBeInTheDocument();
    expect(cancelledTicket.className).not.toMatch(/\bopacity-(?:50|60|70|75)\b/);

    rerender(
      <DigitalTicket
        booking={confirmedBooking}
        currentTime={new Date("2040-06-15T10:00:00.000Z").getTime()}
        cancellationDisabled={false}
        onCancel={vi.fn()}
      />
    );

    expect(
      screen.getByText(/event has already started/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /cancel booking/i })
    ).not.toBeInTheDocument();
  });

  it("disables Cancel Booking when cancellationDisabled is true", () => {
    render(
      <DigitalTicket
        booking={confirmedBooking}
        currentTime={FUTURE_TIME}
        cancellationDisabled
        onCancel={vi.fn()}
      />
    );

    expect(
      screen.getByRole("button", { name: /cancel booking/i })
    ).toBeDisabled();
  });
});
