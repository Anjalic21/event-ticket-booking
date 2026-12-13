import { describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import AddSeatsDialog, {
  type AddSeatsDialogProps,
} from "./AddSeatsDialog";

import type { Event } from "../types/event";

const event: Event = {
  id: "event-1",
  eventCode: "MUSIC001",
  name: "Summer Music Festival",
  venue: "City Arena",
  category: "Music",
  dateTime: "2040-06-15T10:00:00.000Z",
  ticketPrice: "499.99",
  availableSeats: 100,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function setup(
  overrides: Partial<AddSeatsDialogProps> = {}
) {
  const props: AddSeatsDialogProps = {
    event,
    isSubmitting: false,
    confirmationDisabled: false,
    error: null,
    onClose: vi.fn(),
    onConfirm: vi.fn(),
    ...overrides,
  };

  const user = userEvent.setup();

  const view = render(
    <AddSeatsDialog {...props} />
  );

  return { ...view, props, user };
}

function getDialog() {
  return screen.getByRole("dialog", {
    name: /^add seats$/i,
  });
}

function getQuantity() {
  return screen.getByRole("textbox", {
    name: /number of seats to add/i,
  });
}

function getConfirm() {
  return screen.getByRole("button", {
    name: /^add seats$/i,
  });
}

function getCancel() {
  return screen.getByRole("button", {
    name: /^cancel$/i,
  });
}

function getClose() {
  return screen.getByRole("button", {
    name: /close add seats dialog/i,
  });
}

function getIncrease() {
  return screen.getByRole("button", {
    name: /increase quantity/i,
  });
}

function getDecrease() {
  return screen.getByRole("button", {
    name: /decrease quantity/i,
  });
}

function getProjection() {
  return screen.getByTestId(
    "projected-available-seats"
  );
}

function getForm() {
  return screen.getByRole("form", {
    name: /add seats form/i,
  });
}

describe("Add Seats dialog rendering", () => {
  it("renders an accessible modal", () => {
    setup();

    expect(getDialog()).toHaveAttribute(
      "aria-modal",
      "true"
    );
  });

  it("displays the selected event name", () => {
    setup();

    expect(
      within(getDialog()).getByText(event.name)
    ).toBeInTheDocument();
  });

  it("displays the event code", () => {
    setup();

    expect(
      within(getDialog()).getByText(event.eventCode)
    ).toBeInTheDocument();
  });

  it("displays the event venue", () => {
    setup();

    expect(
      within(getDialog()).getByText(event.venue)
    ).toBeInTheDocument();
  });

  it("displays current available seats", () => {
    setup();

    expect(
      within(getDialog()).getByText(
        /current available seats/i
      )
    ).toBeInTheDocument();

    expect(
      within(getDialog()).getByText("100")
    ).toBeInTheDocument();
  });

  it("initializes the quantity to one", () => {
    setup();

    expect(getQuantity()).toHaveValue("1");
  });

  it("displays initial projected availability", () => {
    setup();

    expect(getProjection()).toHaveTextContent(
      /^101$/
    );
  });

  it("supports replenishing sold-out events", () => {
    setup({
      event: { ...event, availableSeats: 0 },
    });

    expect(getProjection()).toHaveTextContent(
      /^1$/
    );

    expect(getConfirm()).toBeEnabled();
  });

  it("explains that existing bookings remain unchanged", () => {
    setup();

    expect(
      within(getDialog()).getByText(
        /existing bookings will remain unchanged/i
      )
    ).toBeInTheDocument();
  });
});

describe("Add Seats quantity controls", () => {
  it("increases the quantity", async () => {
    const { user } = setup();

    await user.click(getIncrease());

    expect(getQuantity()).toHaveValue("2");
    expect(getProjection()).toHaveTextContent(
      /^102$/
    );
  });

  it("decreases the quantity", async () => {
    const { user } = setup();

    await user.click(getIncrease());
    await user.click(getDecrease());

    expect(getQuantity()).toHaveValue("1");
  });

  it("prevents decrementing below one", () => {
    setup();

    expect(getDecrease()).toBeDisabled();
  });

  it("updates projected availability after manual entry", async () => {
    const { user } = setup();

    await user.clear(getQuantity());
    await user.type(getQuantity(), "25");

    expect(getProjection()).toHaveTextContent(
      /^125$/
    );
  });

  it.each([
    "",
    "0",
    "-5",
    "1.5",
    "abc",
    "1e3",
  ])("rejects invalid quantity %j", (quantity) => {
    const { props } = setup();

    fireEvent.change(getQuantity(), {
      target: { value: quantity },
    });

    expect(getQuantity()).toHaveAttribute(
      "aria-invalid",
      "true"
    );

    expect(getConfirm()).toBeDisabled();
    expect(getProjection()).toHaveTextContent("—");

    expect(
      screen.getByRole("alert")
    ).toBeInTheDocument();

    fireEvent.submit(getForm());

    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("rejects projected inventory overflow", () => {
    setup();

    fireEvent.change(getQuantity(), {
      target: { value: "2147483647" },
    });

    expect(getConfirm()).toBeDisabled();

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(/inventory limit/i);
  });

  it("prevents incrementing beyond the inventory limit", () => {
    setup({
      event: {
        ...event,
        availableSeats: 2147483646,
      },
    });

    expect(getIncrease()).toBeDisabled();
    expect(getConfirm()).toBeEnabled();
  });

  it("blocks addition when inventory is already at its limit", () => {
    setup({
      event: {
        ...event,
        availableSeats: 2147483647,
      },
    });

    expect(getConfirm()).toBeDisabled();
    expect(getIncrease()).toBeDisabled();
  });
});

describe("Add Seats submission and dismissal", () => {
  it("does not submit automatically", () => {
    const { props } = setup();

    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("submits the validated numeric quantity", async () => {
    const { props, user } = setup();

    await user.clear(getQuantity());
    await user.type(getQuantity(), "25");
    await user.click(getConfirm());

    expect(props.onConfirm).toHaveBeenCalledOnce();
    expect(props.onConfirm).toHaveBeenCalledWith(25);
  });

  it("calls onClose when Cancel is clicked", async () => {
    const { props, user } = setup();

    await user.click(getCancel());

    expect(props.onClose).toHaveBeenCalledOnce();
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("calls onClose when the close button is clicked", async () => {
    const { props, user } = setup();

    await user.click(getClose());

    expect(props.onClose).toHaveBeenCalledOnce();
  });

  it("closes when Escape is pressed", async () => {
    const { props, user } = setup();

    await user.keyboard("{Escape}");

    expect(props.onClose).toHaveBeenCalledOnce();
  });

  it("disables all controls while submitting", () => {
    setup({ isSubmitting: true });

    expect(getQuantity()).toBeDisabled();
    expect(getIncrease()).toBeDisabled();
    expect(getDecrease()).toBeDisabled();
    expect(getCancel()).toBeDisabled();
    expect(getClose()).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: /adding seats/i,
      })
    ).toBeDisabled();

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(/adding seats/i);
  });

  it("prevents dismissal and forced submission while pending", async () => {
    const { props, user } = setup({
      isSubmitting: true,
    });

    await user.keyboard("{Escape}");
    await user.click(getCancel());
    await user.click(getClose());

    fireEvent.submit(getForm());

    expect(props.onClose).not.toHaveBeenCalled();
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("blocks confirmation after an uncertain outcome", () => {
    const { props } = setup({
      confirmationDisabled: true,
    });

    expect(getConfirm()).toBeDisabled();
    expect(getCancel()).toBeEnabled();
    expect(getClose()).toBeEnabled();

    fireEvent.submit(getForm());

    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("displays an accessible API error", () => {
    setup({
      error: "Unable to add seats",
    });

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent("Unable to add seats");
  });
});

describe("Add Seats dialog accessibility", () => {
  it("focuses the quantity input initially", () => {
    setup();

    expect(getQuantity()).toHaveFocus();
  });

  it("wraps keyboard focus from the last control to the first", async () => {
    const { user } = setup();

    getConfirm().focus();

    await user.tab();

    expect(getClose()).toHaveFocus();
  });

  it("wraps reverse keyboard focus from first to last", async () => {
    const { user } = setup();

    getClose().focus();

    await user.tab({ shift: true });

    expect(getConfirm()).toHaveFocus();
  });

  it("locks body scrolling and restores previous focus on unmount", () => {
    const previousOverflow =
      document.body.style.overflow;

    const trigger = document.createElement("button");
    trigger.textContent = "Open Add Seats";
    document.body.appendChild(trigger);
    trigger.focus();

    try {
      const view = setup();

      expect(
        document.body.style.overflow
      ).toBe("hidden");

      view.unmount();

      expect(
        document.body.style.overflow
      ).toBe(previousOverflow);

      expect(trigger).toHaveFocus();
    } finally {
      trigger.remove();
      document.body.style.overflow =
        previousOverflow;
    }
  });

  it("renders the decorative category poster thumbnail inside the add-seats dialog", () => {
    setup();

    const dialog = screen.getByRole("dialog", { name: /^add seats$/i });
    const poster = dialog.querySelector("img");
    expect(poster).toBeInTheDocument();
    expect(poster).toHaveAttribute("alt", "");
    expect(poster).toHaveAttribute("aria-hidden", "true");
  });
});
