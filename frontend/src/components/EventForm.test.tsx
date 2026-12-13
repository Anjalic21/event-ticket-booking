import { describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
} from "@testing-library/react";

import {
  EventForm,
  type EventFormProps,
} from "./EventForm";

import type {
  EventFormValues,
} from "../events/eventFormValidation";

const validValues: EventFormValues = {
  eventCode: "MUSIC001",
  name: "Summer Music Festival",
  venue: "City Arena",
  category: "Music",
  dateTime: "2040-06-15T18:30",
  ticketPrice: "499.99",
  availableSeats: "100",
};

const fields = [
  ["eventCode", "Event Code"],
  ["name", "Event Name"],
  ["venue", "Venue"],
  ["category", "Category"],
  ["dateTime", "Event Date and Time"],
  ["ticketPrice", "Ticket Price"],
  ["availableSeats", "Available Seats"],
] as const;

function setup(
  overrides: Partial<EventFormProps> = {}
) {
  const props: EventFormProps = {
    mode: "create",
    isSubmitting: false,
    submitError: null,
    onSubmit: vi.fn(),
    onCancel: vi.fn(),
    ...overrides,
  };

  const view = render(<EventForm {...props} />);

  return { ...view, props };
}

function fillForm(
  values: EventFormValues = validValues
) {
  for (const [field, label] of fields) {
    fireEvent.change(
      screen.getByLabelText(label, { exact: false }),
      {
        target: { value: values[field] },
      }
    );
  }
}

function submitForm() {
  fireEvent.click(
    screen.getByRole("button", {
      name: /^create event$/i,
    })
  );
}

describe("Event form rendering", () => {
  it.each(fields)(
    "renders the %s input",
    (_field, label) => {
      setup();

      expect(
        screen.getByLabelText(label, { exact: false })
      ).toBeInTheDocument();
    }
  );

  it("renders the create event button", () => {
    setup();

    expect(
      screen.getByRole("button", {
        name: /^create event$/i,
      })
    ).toBeEnabled();
  });

  it("renders a cancel button", () => {
    setup();

    expect(
      screen.getByRole("button", {
        name: /^cancel$/i,
      })
    ).toBeEnabled();
  });

  it("uses a local date and time input", () => {
    setup();

    expect(
      screen.getByLabelText(
        "Event Date and Time",
        { exact: false }
      )
    ).toHaveAttribute("type", "datetime-local");
  });

  it("starts with empty values in create mode", () => {
    setup();

    for (const [, label] of fields) {
      expect(
        screen.getByLabelText(label, { exact: false })
      ).toHaveValue("");
    }
  });
});

describe("Event form validation", () => {
  it("blocks submission when fields are empty", () => {
    const { props } = setup();

    submitForm();

    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it("displays validation errors for empty fields", () => {
    setup();

    submitForm();

    expect(
      screen.getByText("Event code is required.")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Event name is required.")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Ticket price is required.")
    ).toBeInTheDocument();
  });

  it("marks invalid inputs accessibly", () => {
    setup();

    submitForm();

    const input = screen.getByLabelText(
      "Event Code",
      { exact: false }
    );

    expect(input).toHaveAttribute(
      "aria-invalid",
      "true"
    );

    const descriptionId =
      input.getAttribute("aria-describedby");

    expect(descriptionId).toBeTruthy();

    expect(
      document.getElementById(descriptionId!)
    ).toHaveTextContent("Event code is required.");
  });

  it("clears a field error when corrected", () => {
    setup();

    submitForm();

    const input = screen.getByLabelText(
      "Event Code",
      { exact: false }
    );

    fireEvent.change(input, {
      target: { value: "MUSIC001" },
    });

    expect(
      screen.queryByText("Event code is required.")
    ).not.toBeInTheDocument();

    expect(input).toHaveAttribute(
      "aria-invalid",
      "false"
    );
  });

  it("rejects a negative ticket price", () => {
    const { props } = setup();

    fillForm({
      ...validValues,
      ticketPrice: "-1",
    });

    submitForm();

    expect(props.onSubmit).not.toHaveBeenCalled();

    expect(
      screen.getByLabelText(
        "Ticket Price",
        { exact: false }
      )
    ).toHaveAttribute("aria-invalid", "true");
  });

  it("rejects fractional available seats", () => {
    const { props } = setup();

    fillForm({
      ...validValues,
      availableSeats: "1.5",
    });

    submitForm();

    expect(props.onSubmit).not.toHaveBeenCalled();

    expect(
      screen.getByLabelText(
        "Available Seats",
        { exact: false }
      )
    ).toHaveAttribute("aria-invalid", "true");
  });

  it("preserves valid values after validation fails", () => {
    setup();

    fillForm({
      ...validValues,
      category: "",
    });

    submitForm();

    expect(
      screen.getByLabelText(
        "Event Name",
        { exact: false }
      )
    ).toHaveValue(validValues.name);
  });
});

describe("Event form submission", () => {
  it("submits the validated API payload", () => {
    const { props } = setup();

    fillForm();
    submitForm();

    expect(props.onSubmit).toHaveBeenCalledTimes(1);

    expect(props.onSubmit).toHaveBeenCalledWith({
      eventCode: "MUSIC001",
      name: "Summer Music Festival",
      venue: "City Arena",
      category: "Music",
      dateTime: new Date(
        2040, 5, 15, 18, 30
      ).toISOString(),
      ticketPrice: 499.99,
      availableSeats: 100,
    });
  });

  it("supports free events and zero available seats", () => {
    const { props } = setup();

    fillForm({
      ...validValues,
      ticketPrice: "0",
      availableSeats: "0",
    });

    submitForm();

    expect(props.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        ticketPrice: 0,
        availableSeats: 0,
      })
    );
  });

  it("trims text values before submission", () => {
    const { props } = setup();

    fillForm({
      ...validValues,
      eventCode: "  MUSIC001  ",
      name: "  Summer Music Festival  ",
    });

    submitForm();

    expect(props.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        eventCode: "MUSIC001",
        name: "Summer Music Festival",
      })
    );
  });

  it("calls onCancel without submitting", () => {
    const { props } = setup();

    fireEvent.click(
      screen.getByRole("button", {
        name: /^cancel$/i,
      })
    );

    expect(props.onCancel).toHaveBeenCalledTimes(1);
    expect(props.onSubmit).not.toHaveBeenCalled();
  });
});

describe("Pending submission and server errors", () => {
  it("disables all inputs while submitting", () => {
    setup({ isSubmitting: true });

    for (const [, label] of fields) {
      expect(
        screen.getByLabelText(label, { exact: false })
      ).toBeDisabled();
    }
  });

  it("disables the submit button while submitting", () => {
    setup({ isSubmitting: true });

    expect(
      screen.getByRole("button", {
        name: /^creating event\.\.\.$/i,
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
  });

  it("shows an accessible submission status", () => {
    setup({ isSubmitting: true });

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(/creating event/i);
  });

  it("prevents form submission while pending", () => {
    const { props } = setup({
      initialValues: validValues,
      isSubmitting: true,
    });

    fireEvent.submit(
      screen.getByRole("form", {
        name: /event form/i,
      })
    );

    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it("displays server errors accessibly", () => {
    setup({
      submitError: "Event code already exists",
    });

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent("Event code already exists");
  });

  it("preserves entered values after a server error", () => {
    const { rerender, props } = setup();

    fillForm();

    rerender(
      <EventForm
        {...props}
        submitError="Event code already exists"
      />
    );

    expect(
      screen.getByLabelText(
        "Event Code",
        { exact: false }
      )
    ).toHaveValue("MUSIC001");
  });
});

describe("Reusable edit mode", () => {
  it("prefills existing event values", () => {
    setup({
      mode: "edit",
      initialValues: validValues,
    });

    for (const [field, label] of fields) {
      expect(
        screen.getByLabelText(label, { exact: false })
      ).toHaveValue(validValues[field]);
    }
  });

  it("renders a save changes button", () => {
    setup({
      mode: "edit",
      initialValues: validValues,
    });

    expect(
      screen.getByRole("button", {
        name: /^save changes$/i,
      })
    ).toBeEnabled();
  });

  it("submits updated event values", () => {
    const { props } = setup({
      mode: "edit",
      initialValues: validValues,
    });

    fireEvent.change(
      screen.getByLabelText(
        "Event Name",
        { exact: false }
      ),
      {
        target: { value: "Updated Music Festival" },
      }
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: /^save changes$/i,
      })
    );

    expect(props.onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        eventCode: "MUSIC001",
        name: "Updated Music Festival",
      })
    );
  });

  it("shows the edit submission state", () => {
    setup({
      mode: "edit",
      initialValues: validValues,
      isSubmitting: true,
    });

    expect(
      screen.getByRole("button", {
        name: /^saving changes\.\.\.$/i,
      })
    ).toBeDisabled();
  });
});

describe("Event form submission protection", () => {
  it("disables submission when confirmation is blocked", () => {
    setup({
      initialValues: validValues,
      submissionDisabled: true,
    });

    expect(
      screen.getByRole("button", {
        name: /^create event$/i,
      })
    ).toBeDisabled();
  });

  it("blocks direct form submission when confirmation is disabled", () => {
    const { props } = setup({
      initialValues: validValues,
      submissionDisabled: true,
    });

    fireEvent.submit(
      screen.getByRole("form", {
        name: /event form/i,
      })
    );

    expect(props.onSubmit).not.toHaveBeenCalled();
  });

  it("allows cancellation when submission is blocked", () => {
    const { props } = setup({
      initialValues: validValues,
      submissionDisabled: true,
    });

    const cancelButton = screen.getByRole(
      "button",
      { name: /^cancel$/i }
    );

    expect(cancelButton).toBeEnabled();

    fireEvent.click(cancelButton);

    expect(props.onCancel).toHaveBeenCalledTimes(1);
    expect(props.onSubmit).not.toHaveBeenCalled();
  });
});
