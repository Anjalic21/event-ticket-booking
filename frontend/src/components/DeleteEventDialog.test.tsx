import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";

import DeleteEventDialog, {
  type DeleteEventDialogProps,
} from "./DeleteEventDialog";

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
  overrides: Partial<DeleteEventDialogProps> = {}
) {
  const props: DeleteEventDialogProps = {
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
    <DeleteEventDialog {...props} />
  );

  return {
    ...view,
    props,
    user,
  };
}

function getDialog() {
  return screen.getByRole("dialog", {
    name: /delete event/i,
  });
}

function getKeepButton() {
  return screen.getByRole("button", {
    name: /keep event/i,
  });
}

function getConfirmButton() {
  return screen.getByRole("button", {
    name: /confirm deletion/i,
  });
}

function getCloseButton() {
  return screen.getByRole("button", {
    name: /close deletion dialog/i,
  });
}

describe("Delete Event dialog rendering", () => {
  it("renders an accessible modal dialog", () => {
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

  it("displays the event date", () => {
    setup();

    expect(
      within(getDialog()).getByText(/2040/)
    ).toBeInTheDocument();
  });

  it("displays the available seats", () => {
    setup();

    expect(
      within(getDialog()).getByText(
        /available seats/i
      )
    ).toBeInTheDocument();

    expect(
      within(getDialog()).getByText("100")
    ).toBeInTheDocument();
  });

  it("supports sold-out events", () => {
    setup({
      event: {
        ...event,
        availableSeats: 0,
      },
    });

    expect(
      within(getDialog()).getByText("0")
    ).toBeInTheDocument();
  });

  it("warns that deletion cannot be undone", () => {
    setup();

    expect(
      within(getDialog()).getByText(
        /cannot be undone/i
      )
    ).toBeInTheDocument();
  });

  it("explains the existing booking restriction", () => {
    setup();

    expect(
      within(getDialog()).getByText(
        /events with existing bookings cannot be deleted/i
      )
    ).toBeInTheDocument();
  });

  it("renders enabled confirmation controls", () => {
    setup();

    expect(getKeepButton()).toBeEnabled();
    expect(getConfirmButton()).toBeEnabled();
    expect(getCloseButton()).toBeEnabled();
  });
});

describe("Delete Event dialog interactions", () => {
  it("closes without deleting when Keep Event is clicked", async () => {
    const { user, props } = setup();

    await user.click(getKeepButton());

    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("closes without deleting when the close button is clicked", async () => {
    const { user, props } = setup();

    await user.click(getCloseButton());

    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("calls the confirmation callback when confirmed", async () => {
    const { user, props } = setup();

    await user.click(getConfirmButton());

    expect(props.onConfirm).toHaveBeenCalledTimes(1);
    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("closes when Escape is pressed", () => {
    const { props } = setup();

    fireEvent.keyDown(document, {
      key: "Escape",
    });

    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("does not confirm deletion automatically", () => {
    const { props } = setup();

    expect(props.onConfirm).not.toHaveBeenCalled();
  });
});

describe("Delete Event dialog submission safety", () => {
  it("disables all action buttons while deleting", () => {
    setup({
      isSubmitting: true,
    });

    expect(getKeepButton()).toBeDisabled();
    expect(getCloseButton()).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: /deleting/i,
      })
    ).toBeDisabled();
  });

  it("displays an accessible pending indicator", () => {
    setup({
      isSubmitting: true,
    });

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(/deleting/i);
  });

  it("does not close on Escape while deleting", () => {
    const { props } = setup({
      isSubmitting: true,
    });

    fireEvent.keyDown(document, {
      key: "Escape",
    });

    expect(props.onClose).not.toHaveBeenCalled();
  });

  it("prevents confirmation while deleting", async () => {
    const { user, props } = setup({
      isSubmitting: true,
    });

    await user.click(
      screen.getByRole("button", {
        name: /deleting/i,
      })
    );

    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("blocks confirmation when the outcome is uncertain", async () => {
    const { user, props } = setup({
      confirmationDisabled: true,
    });

    expect(getConfirmButton()).toBeDisabled();

    await user.click(getConfirmButton());

    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it("allows dismissal when confirmation is blocked", async () => {
    const { user, props } = setup({
      confirmationDisabled: true,
    });

    expect(getKeepButton()).toBeEnabled();
    expect(getCloseButton()).toBeEnabled();

    await user.click(getKeepButton());

    expect(props.onClose).toHaveBeenCalledTimes(1);
  });

  it("displays server errors accessibly", () => {
    setup({
      error: "Cannot delete an event with bookings.",
    });

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Cannot delete an event with bookings."
    );
  });

  it("does not display an error when none exists", () => {
    setup();

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();
  });
});

describe("Delete Event dialog accessibility", () => {
  it("initially focuses the non-destructive action", () => {
    setup();

    expect(getKeepButton()).toHaveFocus();
  });

  it("wraps forward keyboard focus inside the dialog", () => {
    setup();

    getConfirmButton().focus();

    fireEvent.keyDown(document, {
      key: "Tab",
    });

    expect(getCloseButton()).toHaveFocus();
  });

  it("wraps backward keyboard focus inside the dialog", () => {
    setup();

    getCloseButton().focus();

    fireEvent.keyDown(document, {
      key: "Tab",
      shiftKey: true,
    });

    expect(getConfirmButton()).toHaveFocus();
  });

  it("keeps keyboard focus inside while deleting", () => {
    setup({
      isSubmitting: true,
    });

    fireEvent.keyDown(document, {
      key: "Tab",
    });

    expect(getDialog()).toHaveFocus();
  });

  it("prevents background scrolling while open", () => {
    setup();

    expect(document.body.style.overflow).toBe(
      "hidden"
    );
  });

  it("restores background scrolling after unmounting", () => {
    const previousOverflow =
      document.body.style.overflow;

    const { unmount } = setup();

    expect(document.body.style.overflow).toBe(
      "hidden"
    );

    unmount();

    expect(document.body.style.overflow).toBe(
      previousOverflow
    );
  });

  it("restores focus to the previous element", () => {
    const trigger = document.createElement("button");

    document.body.appendChild(trigger);

    try {
      trigger.focus();

      const { unmount } = setup();

      expect(getKeepButton()).toHaveFocus();

      unmount();

      expect(trigger).toHaveFocus();
    } finally {
      trigger.remove();
    }
  });

  it("renders the decorative category poster thumbnail inside the delete confirmation dialog", () => {
    setup();

    const dialog = screen.getByRole("dialog", { name: /^delete event$/i });
    const poster = dialog.querySelector("img");
    expect(poster).toBeInTheDocument();
    expect(poster).toHaveAttribute("alt", "");
    expect(poster).toHaveAttribute("aria-hidden", "true");
  });
});
