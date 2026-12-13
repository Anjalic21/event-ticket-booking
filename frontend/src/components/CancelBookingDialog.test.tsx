import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import CancelBookingDialog from "./CancelBookingDialog";
import { resolveEventVisuals } from "../events/eventVisuals";
import type { BookingWithEvent } from "../types/booking";

const booking: BookingWithEvent = {
  id: "booking-1",
  userId: "user-1",
  eventId: "event-1",
  ticketCount: 2,
  totalPrice: "299.50",
  bookedAt: "2026-12-12T10:00:00.000Z",
  status: "CONFIRMED",
  event: {
    id: "event-1",
    eventCode: "THEA001",
    name: "Evening Theatre Gala",
    venue: "Royal Stage",
    category: "Theatre",
    dateTime: "2040-09-20T19:30:00.000Z",
  },
};

describe("CancelBookingDialog", () => {
  it("renders accessible dialog with event poster thumbnail, booking details, and inventory note", () => {
    render(
      <CancelBookingDialog
        booking={booking}
        isSubmitting={false}
        confirmationDisabled={false}
        error={null}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    const dialog = screen.getByRole("dialog", { name: /cancel booking/i });
    expect(dialog).toHaveAttribute("aria-modal", "true");

    expect(within(dialog).getByText("Evening Theatre Gala")).toBeInTheDocument();
    expect(within(dialog).getByText("Royal Stage")).toBeInTheDocument();
    expect(within(dialog).getByText(/2 tickets/i)).toBeInTheDocument();
    expect(within(dialog).getByText("299.50")).toBeInTheDocument();
    expect(
      within(dialog).getByText(/reserved seats will become available/i)
    ).toBeInTheDocument();

    const poster = dialog.querySelector("img");
    expect(poster).toBeInTheDocument();
    expect(poster).toHaveAttribute(
      "src",
      resolveEventVisuals("Theatre").posterSrc
    );
    expect(poster).toHaveAttribute("alt", "");
    expect(poster).toHaveAttribute("aria-hidden", "true");
  });

  it("moves initial focus to Keep Booking and handles Keep Booking, Confirm Cancellation, and Escape", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onConfirm = vi.fn();

    render(
      <CancelBookingDialog
        booking={booking}
        isSubmitting={false}
        confirmationDisabled={false}
        error={null}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    );

    const keepButton = screen.getByRole("button", { name: /keep booking/i });
    expect(keepButton).toHaveFocus();

    await user.click(keepButton);
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole("button", { name: /confirm cancellation/i })
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);

    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("locks controls and Escape during submission and disables confirmation when disabled", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const { rerender } = render(
      <CancelBookingDialog
        booking={booking}
        isSubmitting
        confirmationDisabled={false}
        error={null}
        onClose={onClose}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.getByRole("button", { name: /keep booking/i })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /close cancellation dialog/i })
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: /cancelling/i })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(/cancelling/i);

    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();

    rerender(
      <CancelBookingDialog
        booking={booking}
        isSubmitting={false}
        confirmationDisabled
        error="Cancellation uncertain"
        onClose={onClose}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Cancellation uncertain"
    );
    expect(
      screen.getByRole("button", { name: /confirm cancellation/i })
    ).toBeDisabled();
  });

  it("traps forward Tab and reverse Shift+Tab keyboard focus inside the dialog", async () => {
    const user = userEvent.setup();

    render(
      <CancelBookingDialog
        booking={booking}
        isSubmitting={false}
        confirmationDisabled={false}
        error={null}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    const closeButton = screen.getByRole("button", {
      name: /close cancellation dialog/i,
    });
    const keepButton = screen.getByRole("button", {
      name: /keep booking/i,
    });
    const confirmButton = screen.getByRole("button", {
      name: /confirm cancellation/i,
    });

    expect(keepButton).toHaveFocus();

    await user.tab();
    expect(confirmButton).toHaveFocus();

    await user.tab();
    expect(closeButton).toHaveFocus();

    await user.tab({ shift: true });
    expect(confirmButton).toHaveFocus();
  });

  it("restores keyboard focus to the trigger control when unmounted", async () => {
    const user = userEvent.setup();

    function DialogHarness() {
      const [isOpen, setIsOpen] = useState(false);

      return (
        <div>
          <button type="button" onClick={() => setIsOpen(true)}>
            Open cancel trigger
          </button>

          {isOpen && (
            <CancelBookingDialog
              booking={booking}
              isSubmitting={false}
              confirmationDisabled={false}
              error={null}
              onClose={() => setIsOpen(false)}
              onConfirm={vi.fn()}
            />
          )}
        </div>
      );
    }

    render(<DialogHarness />);

    const trigger = screen.getByRole("button", {
      name: /open cancel trigger/i,
    });
    await user.click(trigger);

    expect(
      screen.getByRole("button", { name: /keep booking/i })
    ).toHaveFocus();

    await user.click(
      screen.getByRole("button", { name: /keep booking/i })
    );

    expect(trigger).toHaveFocus();
  });
});
