import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import BookingDialog from "./BookingDialog";
import type { BookingDialogProps } from "./BookingDialog";
import type { Event } from "../types/event";

const event: Event = {
  id: "event-123",
  eventCode: "MUSIC-001",
  name: "Music Festival",
  venue: "Delhi Arena",
  category: "Music",
  dateTime: "2099-12-20T12:00:00.000Z",
  ticketPrice: "499.99",
  availableSeats: 10,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function setup(
  overrides: Partial<BookingDialogProps> = {}
) {
  const props: BookingDialogProps = {
    event,
    isSubmitting: false,
    error: null,
    onClose: vi.fn(),
    onConfirm: vi.fn(),
    ...overrides,
  };

  const user = userEvent.setup();
  const view = render(<BookingDialog {...props} />);

  return { user, props, ...view };
}

function quantityInput() {
  return screen.getByRole("textbox", {
    name: /number of tickets/i,
  });
}

function confirmButton() {
  return screen.getByRole("button", {
    name: /confirm booking/i,
  });
}

describe("BookingDialog", () => {
  describe("event information", () => {
    it("renders an accessible booking dialog", () => {
      setup();

      expect(
        screen.getByRole("dialog", {
          name: /book tickets/i,
        })
      ).toBeInTheDocument();
    });

    it("displays the selected event name", () => {
      setup();

      expect(
        screen.getByText("Music Festival")
      ).toBeInTheDocument();
    });

    it("displays the event venue", () => {
      setup();

      expect(
        screen.getByText("Delhi Arena")
      ).toBeInTheDocument();
    });

    it("displays available seats", () => {
      setup();

      expect(
        screen.getByText(/10 seats available/i)
      ).toBeInTheDocument();
    });

    it("defaults to one ticket", () => {
      setup();

      expect(quantityInput()).toHaveValue("1");
    });

    it("does not submit when opened", () => {
      const { props } = setup();

      expect(quantityInput()).toBeInTheDocument();
      expect(props.onConfirm).not.toHaveBeenCalled();
    });
  });

  describe("ticket quantity controls", () => {
    it("increases the ticket quantity", async () => {
      const { user } = setup();

      await user.click(
        screen.getByRole("button", {
          name: /increase quantity/i,
        })
      );

      expect(quantityInput()).toHaveValue("2");
    });

    it("decreases the ticket quantity", async () => {
      const { user } = setup();

      await user.click(
        screen.getByRole("button", {
          name: /increase quantity/i,
        })
      );

      await user.click(
        screen.getByRole("button", {
          name: /decrease quantity/i,
        })
      );

      expect(quantityInput()).toHaveValue("1");
    });

    it("disables decrease at the minimum quantity", () => {
      setup();

      expect(
        screen.getByRole("button", {
          name: /decrease quantity/i,
        })
      ).toBeDisabled();
    });

    it("disables increase at the available seat limit", () => {
      setup({
        event: { ...event, availableSeats: 1 },
      });

      expect(
        screen.getByRole("button", {
          name: /increase quantity/i,
        })
      ).toBeDisabled();
    });

    it("allows manual quantity entry", async () => {
      const { user } = setup();

      await user.clear(quantityInput());
      await user.type(quantityInput(), "5");

      expect(quantityInput()).toHaveValue("5");
    });

    it.each(["", "0", "-1", "1.5", "abc", "11"])(
      "prevents confirmation for invalid quantity %j",
      async (quantity) => {
        const { user, props } = setup();

        await user.clear(quantityInput());

        if (quantity) {
          await user.type(quantityInput(), quantity);
        }

        expect(confirmButton()).toBeDisabled();
        expect(quantityInput()).toHaveAttribute(
          "aria-invalid",
          "true"
        );

        expect(props.onConfirm).not.toHaveBeenCalled();
      }
    );

    it("allows confirmation after correcting an invalid quantity", async () => {
      const { user } = setup();

      await user.clear(quantityInput());
      await user.type(quantityInput(), "11");

      expect(confirmButton()).toBeDisabled();

      await user.clear(quantityInput());
      await user.type(quantityInput(), "3");

      expect(confirmButton()).toBeEnabled();
    });
  });

  describe("price calculation", () => {
    it("displays the initial total price", () => {
      setup();

      expect(
        screen.getByTestId("booking-total")
      ).toHaveTextContent("499.99");
    });

    it("updates the total when quantity changes", async () => {
      const { user } = setup();

      await user.clear(quantityInput());
      await user.type(quantityInput(), "3");

      expect(
        screen.getByTestId("booking-total")
      ).toHaveTextContent("1499.97");
    });

    it("calculates decimal prices accurately", async () => {
      const { user } = setup({
        event: { ...event, ticketPrice: "0.10" },
      });

      await user.clear(quantityInput());
      await user.type(quantityInput(), "3");

      expect(
        screen.getByTestId("booking-total")
      ).toHaveTextContent("0.30");
    });

    it("supports free events", () => {
      setup({
        event: { ...event, ticketPrice: "0" },
      });

      expect(
        screen.getByTestId("booking-total")
      ).toHaveTextContent("0.00");

      expect(confirmButton()).toBeEnabled();
    });

    it("prevents totals exceeding the backend limit", async () => {
      const { user } = setup({
        event: {
          ...event,
          ticketPrice: "9999999999.99",
        },
      });

      await user.clear(quantityInput());
      await user.type(quantityInput(), "2");

      expect(confirmButton()).toBeDisabled();
    });
  });

  describe("confirmation and cancellation", () => {
    it("confirms the selected ticket quantity", async () => {
      const { user, props } = setup();

      await user.clear(quantityInput());
      await user.type(quantityInput(), "3");
      await user.click(confirmButton());

      expect(props.onConfirm).toHaveBeenCalledTimes(1);
      expect(props.onConfirm).toHaveBeenCalledWith(3);
    });

    it("cancels without submitting a booking", async () => {
      const { user, props } = setup();

      await user.click(
        screen.getByRole("button", {
          name: /^cancel$/i,
        })
      );

      expect(props.onClose).toHaveBeenCalledTimes(1);
      expect(props.onConfirm).not.toHaveBeenCalled();
    });

    it("closes through the close button", async () => {
      const { user, props } = setup();

      await user.click(
        screen.getByRole("button", {
          name: /close booking dialog/i,
        })
      );

      expect(props.onClose).toHaveBeenCalledTimes(1);
      expect(props.onConfirm).not.toHaveBeenCalled();
    });

    it("supports Escape keyboard dismissal", async () => {
      const { user, props } = setup();

      expect(
        screen.getByRole("dialog")
      ).toBeInTheDocument();

      await user.keyboard("{Escape}");

      expect(props.onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("pending submission", () => {
    it("displays a pending submission message", () => {
      setup({ isSubmitting: true });

      expect(
        screen.getByRole("status")
      ).toHaveTextContent(/booking/i);
    });

    it("disables confirmation while submitting", () => {
      setup({ isSubmitting: true });

      expect(
        screen.getByRole("button", {
          name: /^booking\.\.\.$/i,
        })
      ).toBeDisabled();
    });

    it("disables quantity controls while submitting", () => {
      setup({ isSubmitting: true });

      expect(quantityInput()).toBeDisabled();

      expect(
        screen.getByRole("button", {
          name: /increase quantity/i,
        })
      ).toBeDisabled();

      expect(
        screen.getByRole("button", {
          name: /decrease quantity/i,
        })
      ).toBeDisabled();
    });

    it("disables cancellation while submitting", () => {
      setup({ isSubmitting: true });

      expect(
        screen.getByRole("button", {
          name: /^cancel$/i,
        })
      ).toBeDisabled();

      expect(
        screen.getByRole("button", {
          name: /close booking dialog/i,
        })
      ).toBeDisabled();
    });

    it("prevents Escape dismissal while submitting", async () => {
      const { user, props } = setup({
        isSubmitting: true,
      });

      expect(
        screen.getByRole("dialog")
      ).toBeInTheDocument();

      await user.keyboard("{Escape}");

      expect(props.onClose).not.toHaveBeenCalled();
    });
  });

  describe("errors and event eligibility", () => {
    it("displays the supplied booking error", () => {
      setup({
        error: "Insufficient available seats",
      });

      expect(
        screen.getByRole("alert")
      ).toHaveTextContent(
        "Insufficient available seats"
      );
    });

    it("preserves quantity when a booking is rejected", async () => {
      const { user, props, rerender } = setup();

      await user.clear(quantityInput());
      await user.type(quantityInput(), "3");

      rerender(
        <BookingDialog
          {...props}
          error="Insufficient available seats"
        />
      );

      expect(quantityInput()).toHaveValue("3");
    });

    it("prevents booking sold-out events", () => {
      setup({
        event: { ...event, availableSeats: 0 },
      });

      expect(confirmButton()).toBeDisabled();
    });

    it("prevents booking events that have started", () => {
      setup({
        event: {
          ...event,
          dateTime: "2000-01-01T00:00:00.000Z",
        },
      });

      expect(confirmButton()).toBeDisabled();
    });

    it("moves initial keyboard focus into the dialog", () => {
      setup();

      expect(quantityInput()).toHaveFocus();
    });

    it("renders the category event poster decoratively inside the booking dialog", () => {
      setup();

      const dialog = screen.getByRole("dialog", { name: /book tickets/i });
      const poster = dialog.querySelector("img");
      expect(poster).toBeInTheDocument();
      expect(poster).toHaveAttribute("alt", "");
      expect(poster).toHaveAttribute("aria-hidden", "true");
    });

    it("traps forward Tab and reverse Shift+Tab focus within enabled dialog controls", async () => {
      const { user } = setup();

      const closeButton = screen.getByRole("button", {
        name: /close booking dialog/i,
      });
      const confirm = confirmButton();

      confirm.focus();
      expect(confirm).toHaveFocus();

      await user.tab();
      expect(closeButton).toHaveFocus();

      await user.tab({ shift: true });
      expect(confirm).toHaveFocus();
    });

    it("blocks booking submission when an upcoming event starts while the dialog remains open", () => {
      vi.useFakeTimers();

      try {
        vi.setSystemTime(new Date("2040-06-15T09:59:59.500Z"));

        const soonEvent: Event = {
          ...event,
          dateTime: "2040-06-15T10:00:00.000Z",
        };

        const { props } = setup({ event: soonEvent });

        expect(confirmButton()).toBeEnabled();

        vi.setSystemTime(new Date("2040-06-15T10:00:00.000Z"));
        fireEvent.click(confirmButton());

        expect(props.onConfirm).not.toHaveBeenCalled();

        act(() => {
          vi.advanceTimersByTime(1000);
        });

        expect(
          screen.getByText("This event has already started.")
        ).toBeInTheDocument();
        expect(confirmButton()).toBeDisabled();
      } finally {
        vi.useRealTimers();
      }
    });
  });
});
