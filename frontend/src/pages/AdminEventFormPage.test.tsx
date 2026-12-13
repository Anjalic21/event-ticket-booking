import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";

import {
  MemoryRouter,
  Route,
  Routes,
} from "react-router-dom";

import { AdminEventFormPage } from "./AdminEventFormPage";
import { createEvent, listUpcomingEvents } from "../events/events.api";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";

import type {
  EventMutationResponse,
  CreateEventInput,
} from "../types/event";

vi.mock("../events/events.api", () => ({
  createEvent: vi.fn(),
  listUpcomingEvents: vi.fn().mockResolvedValue({ events: [] }),
}));

vi.mock("../auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockCreate = vi.mocked(createEvent);
const mockAuth = vi.mocked(useAuth);

const TOKEN_A = "administrator-token-a";
const TOKEN_B = "administrator-token-b";

const values = {
  eventCode: "MUSIC001",
  name: "Summer Music Festival",
  venue: "City Arena",
  category: "Music",
  dateTime: "2040-06-15T18:30",
  ticketPrice: "499.99",
  availableSeats: "100",
};

const input: CreateEventInput = {
  ...values,
  dateTime: new Date(
    2040, 5, 15, 18, 30
  ).toISOString(),
  ticketPrice: 499.99,
  availableSeats: 100,
};

const response: EventMutationResponse = {
  message: "Event created successfully",
  event: {
    ...input,
    id: "event-123",
    ticketPrice: "499.99",
    createdAt: "2026-12-13T10:00:00.000Z",
    updatedAt: "2026-12-13T10:00:00.000Z",
  },
};

function setAuth(token: string) {
  mockAuth.mockReturnValue({
    token,
    user: {
      id: token,
      name: "Administrator",
      email: "admin@example.com",
      role: "ADMIN",
    },
    isAuthenticated: true,
    isLoading: false,
  } as ReturnType<typeof useAuth>);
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

function TestApp({
  path = "/admin/events/new",
}: {
  path?: string;
}) {
  return (
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/admin"
          element={<h1>Manage Events</h1>}
        />

        <Route
          path="/admin/events/new"
          element={
            <AdminEventFormPage mode="create" />
          }
        />

        <Route
          path="/admin/events/:id/edit"
          element={
            <AdminEventFormPage mode="edit" />
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

function fillForm(
  overrides: Partial<typeof values> = {}
) {
  const formValues = {
    ...values,
    ...overrides,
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

  for (const [field, label] of fields) {
    fireEvent.change(
      screen.getByLabelText(label, {
        exact: false,
      }),
      {
        target: {
          value: formValues[field],
        },
      }
    );
  }
}

function submit() {
  fireEvent.click(
    screen.getByRole("button", {
      name: /^create event$/i,
    })
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(listUpcomingEvents).mockResolvedValue({ events: [] });
  setAuth(TOKEN_A);
  mockCreate.mockResolvedValue(response);
});

describe("Create Event page rendering", () => {
  it("renders the Create Event heading", () => {
    render(<TestApp />);

    expect(
      screen.getByRole("heading", {
        name: /^create event$/i,
      })
    ).toBeInTheDocument();
  });

  it("renders the reusable event form", () => {
    render(<TestApp />);

    expect(
      screen.getByRole("form", {
        name: /event form/i,
      })
    ).toBeInTheDocument();
  });

  it("does not create an event on initial render", () => {
    render(<TestApp />);

    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("provides a link back to Manage Events", () => {
    render(<TestApp />);

    expect(
      screen.getByRole("link", {
        name: /back to manage events/i,
      })
    ).toHaveAttribute("href", "/admin");
  });
});

describe("Create Event submission", () => {
  it("does not call the API for invalid values", () => {
    render(<TestApp />);

    submit();

    expect(mockCreate).not.toHaveBeenCalled();

    expect(
      screen.getByText("Event code is required.")
    ).toBeInTheDocument();
  });

  it("submits the exact payload with the admin token", async () => {
    render(<TestApp />);

    fillForm();
    submit();

    expect(mockCreate).toHaveBeenCalledTimes(1);

    expect(mockCreate).toHaveBeenCalledWith(
      TOKEN_A,
      input
    );

    await screen.findByRole("heading", {
      name: /manage events/i,
    });
  });

  it("navigates to the dashboard after success", async () => {
    render(<TestApp />);

    fillForm();
    submit();

    expect(
      await screen.findByRole("heading", {
        name: /manage events/i,
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("form", {
        name: /event form/i,
      })
    ).not.toBeInTheDocument();
  });

  it("supports creating a free event with zero seats", async () => {
    render(<TestApp />);

    fillForm({
      ticketPrice: "0",
      availableSeats: "0",
    });

    submit();

    expect(mockCreate).toHaveBeenCalledWith(
      TOKEN_A,
      expect.objectContaining({
        ticketPrice: 0,
        availableSeats: 0,
      })
    );

    await screen.findByRole("heading", {
      name: /manage events/i,
    });
  });

  it("returns to the dashboard on cancellation", async () => {
    render(<TestApp />);

    fireEvent.click(
      screen.getByRole("button", {
        name: /^cancel$/i,
      })
    );

    expect(
      await screen.findByRole("heading", {
        name: /manage events/i,
      })
    ).toBeInTheDocument();

    expect(mockCreate).not.toHaveBeenCalled();
  });
});

describe("Pending creation requests", () => {
  it("disables submission and cancellation while pending", async () => {
    const pending =
      deferred<EventMutationResponse>();

    mockCreate.mockReturnValueOnce(
      pending.promise
    );

    render(<TestApp />);

    fillForm();
    submit();

    expect(
      screen.getByRole("button", {
        name: /^creating event\.\.\.$/i,
      })
    ).toBeDisabled();

    expect(
      screen.getByRole("button", {
        name: /^cancel$/i,
      })
    ).toBeDisabled();

    expect(
      screen.getByLabelText(/event name/i)
    ).toBeDisabled();

    await act(async () => {
      pending.resolve(response);
    });
  });

  it("prevents duplicate pending submissions", async () => {
    const pending =
      deferred<EventMutationResponse>();

    mockCreate.mockReturnValueOnce(
      pending.promise
    );

    render(<TestApp />);

    fillForm();

    const form = screen.getByRole("form", {
      name: /event form/i,
    });

    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });

    expect(mockCreate).toHaveBeenCalledTimes(1);

    await act(async () => {
      pending.resolve(response);
    });
  });

  it("does not navigate away before creation finishes", async () => {
    const pending =
      deferred<EventMutationResponse>();

    mockCreate.mockReturnValueOnce(
      pending.promise
    );

    render(<TestApp />);

    fillForm();
    submit();

    expect(
      screen.getByRole("heading", {
        name: /^create event$/i,
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", {
        name: /manage events/i,
      })
    ).not.toBeInTheDocument();

    await act(async () => {
      pending.resolve(response);
    });
  });
});

describe("Create Event error handling", () => {
  it("displays duplicate event code errors", async () => {
    mockCreate.mockRejectedValueOnce(
      new ApiError(
        409,
        "Event code already exists"
      )
    );

    render(<TestApp />);

    fillForm();
    submit();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Event code already exists"
    );
  });

  it("preserves entered values after API failure", async () => {
    mockCreate.mockRejectedValueOnce(
      new ApiError(
        409,
        "Event code already exists"
      )
    );

    render(<TestApp />);

    fillForm();
    submit();

    await screen.findByRole("alert");

    expect(
      screen.getByLabelText(/event code/i)
    ).toHaveValue("MUSIC001");

    expect(
      screen.getByLabelText(/event name/i)
    ).toHaveValue("Summer Music Festival");

    expect(
      screen.getByLabelText(/ticket price/i)
    ).toHaveValue("499.99");
  });

  it("allows correction and retry after a duplicate code", async () => {
    mockCreate.mockRejectedValueOnce(
      new ApiError(
        409,
        "Event code already exists"
      )
    );

    render(<TestApp />);

    fillForm();
    submit();

    await screen.findByRole("alert");

    fireEvent.change(
      screen.getByLabelText(/event code/i),
      {
        target: { value: "MUSIC002" },
      }
    );

    mockCreate.mockResolvedValueOnce({
      ...response,
      event: {
        ...response.event,
        eventCode: "MUSIC002",
      },
    });

    submit();

    expect(mockCreate).toHaveBeenCalledTimes(2);

    expect(mockCreate).toHaveBeenLastCalledWith(
      TOKEN_A,
      expect.objectContaining({
        eventCode: "MUSIC002",
      })
    );

    await screen.findByRole("heading", {
      name: /manage events/i,
    });
  });

  it("displays backend validation errors", async () => {
    mockCreate.mockRejectedValueOnce(
      new ApiError(
        400,
        "Invalid event details"
      )
    );

    render(<TestApp />);

    fillForm();
    submit();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Invalid event details"
    );
  });

  it("displays administrator permission errors", async () => {
    mockCreate.mockRejectedValueOnce(
      new ApiError(
        403,
        "Admin access required"
      )
    );

    render(<TestApp />);

    fillForm();
    submit();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Admin access required"
    );
  });

  it.each([0, 408, 500])(
    "warns about uncertain creation outcomes for status %i",
    async (status) => {
      mockCreate.mockRejectedValueOnce(
        new ApiError(
          status,
          "Unable to create event"
        )
      );

      render(<TestApp />);

      fillForm();
      submit();

      const alert =
        await screen.findByRole("alert");

      expect(alert).toHaveTextContent(
        /uncertain/i
      );

      expect(alert).toHaveTextContent(
        /check.*event/i
      );

      expect(mockCreate).toHaveBeenCalledTimes(1);
    }
  );

  it("does not accept a malformed success response", async () => {
    mockCreate.mockResolvedValueOnce(
      {} as EventMutationResponse
    );

    render(<TestApp />);

    fillForm();
    submit();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(/uncertain/i);

    expect(
      screen.getByRole("heading", {
        name: /^create event$/i,
      })
    ).toBeInTheDocument();
  });
});

describe("Create Event session safety", () => {
  it("ignores an old successful request after a session change", async () => {
    const pending =
      deferred<EventMutationResponse>();

    mockCreate.mockReturnValueOnce(
      pending.promise
    );

    const { rerender } = render(<TestApp />);

    fillForm();
    submit();

    setAuth(TOKEN_B);
    rerender(<TestApp />);

    await act(async () => {
      pending.resolve(response);
    });

    expect(
      screen.getByRole("heading", {
        name: /^create event$/i,
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", {
        name: /manage events/i,
      })
    ).not.toBeInTheDocument();

    expect(
      screen.getByLabelText(/event code/i)
    ).toHaveValue("");
  });

  it("ignores an old failed request after a session change", async () => {
    const pending =
      deferred<EventMutationResponse>();

    mockCreate.mockReturnValueOnce(
      pending.promise
    );

    const { rerender } = render(<TestApp />);

    fillForm();
    submit();

    setAuth(TOKEN_B);
    rerender(<TestApp />);

    await act(async () => {
      pending.reject(
        new ApiError(
          409,
          "Event code already exists"
        )
      );
    });

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();

    expect(
      screen.getByLabelText(/event code/i)
    ).toHaveValue("");
  });

  it("uses the new token for subsequent creation", async () => {
    const { rerender } = render(<TestApp />);

    setAuth(TOKEN_B);
    rerender(<TestApp />);

    fillForm();
    submit();

    expect(mockCreate).toHaveBeenCalledWith(
      TOKEN_B,
      input
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", {
          name: /manage events/i,
        })
      ).toBeInTheDocument();
    });
  });
});

describe("Edit route compatibility", () => {
  it("preserves the existing Edit Event route", () => {
    render(
      <TestApp path="/admin/events/event-123/edit" />
    );

    expect(
      screen.getByRole("heading", {
        name: /^edit event$/i,
      })
    ).toBeInTheDocument();

    expect(mockCreate).not.toHaveBeenCalled();
  });
});

describe("Create Event submission safety regression", () => {
  it.each([0, 408, 500])(
    "disables another creation attempt after uncertain status %i",
    async (status) => {
      mockCreate.mockRejectedValueOnce(
        new ApiError(
          status,
          "Unable to confirm event creation"
        )
      );

      render(<TestApp />);

      fillForm();
      submit();

      await screen.findByRole("alert");

      expect(
        screen.getByRole("button", {
          name: /^create event$/i,
        })
      ).toBeDisabled();

      expect(mockCreate).toHaveBeenCalledTimes(1);
    }
  );

  it("disables retry after a malformed success response", async () => {
    mockCreate.mockResolvedValueOnce(
      {} as EventMutationResponse
    );

    render(<TestApp />);

    fillForm();
    submit();

    await screen.findByRole("alert");

    expect(
      screen.getByRole("button", {
        name: /^create event$/i,
      })
    ).toBeDisabled();

    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it("blocks forced form submission after an uncertain outcome", async () => {
    mockCreate.mockRejectedValueOnce(
      new ApiError(
        0,
        "Unable to connect to the server"
      )
    );

    render(<TestApp />);

    fillForm();
    submit();

    await screen.findByRole("alert");

    fireEvent.submit(
      screen.getByRole("form", {
        name: /event form/i,
      })
    );

    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it("allows returning to the dashboard after an uncertain outcome", async () => {
    mockCreate.mockRejectedValueOnce(
      new ApiError(
        500,
        "Unable to confirm event creation"
      )
    );

    render(<TestApp />);

    fillForm();
    submit();

    await screen.findByRole("alert");

    const cancelButton = screen.getByRole(
      "button",
      { name: /^cancel$/i }
    );

    expect(cancelButton).toBeEnabled();

    fireEvent.click(cancelButton);

    expect(
      await screen.findByRole("heading", {
        name: /manage events/i,
      })
    ).toBeInTheDocument();

    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it("keeps submission available after a definite duplicate code rejection", async () => {
    mockCreate.mockRejectedValueOnce(
      new ApiError(
        409,
        "Event code already exists"
      )
    );

    render(<TestApp />);

    fillForm();
    submit();

    await screen.findByRole("alert");

    expect(
      screen.getByRole("button", {
        name: /^create event$/i,
      })
    ).toBeEnabled();

    expect(
      screen.getByLabelText(/event code/i)
    ).toBeEnabled();

    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it("disables the page back link while creation is pending", async () => {
    const pending =
      deferred<EventMutationResponse>();

    mockCreate.mockReturnValueOnce(
      pending.promise
    );

    render(<TestApp />);

    fillForm();
    submit();

    expect(
      screen.queryByRole("link", {
        name: /back to manage events/i,
      })
    ).not.toBeInTheDocument();

    expect(
      screen.getByText(/back to manage events/i)
    ).toHaveAttribute("aria-disabled", "true");

    await act(async () => {
      pending.resolve(response);
    });
  });

  it("renders Eventora Studio branding and updates Live Event Preview while typing", () => {
    render(<TestApp />);

    expect(screen.getByText("Eventora Studio")).toBeInTheDocument();

    const preview = screen.getByRole("complementary", {
      name: /live event preview/i,
    });
    expect(within(preview).getByText("Untitled Event")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/event name/i), {
      target: { value: "Jazz Under Stars" },
    });
    fireEvent.change(screen.getByLabelText(/category/i), {
      target: { value: "Music" },
    });

    expect(within(preview).getByText("Jazz Under Stars")).toBeInTheDocument();
    expect(within(preview).getByText("Music")).toBeInTheDocument();
  });
});
