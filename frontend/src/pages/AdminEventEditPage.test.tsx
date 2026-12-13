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
  within,
} from "@testing-library/react";

import {
  MemoryRouter,
  Route,
  Routes,
} from "react-router-dom";

import { AdminEventFormPage } from "./AdminEventFormPage";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";

import {
  listUpcomingEvents,
  createEvent,
  updateEvent,
} from "../events/events.api";

import type {
  Event,
  EventsResponse,
} from "../types/event";

vi.mock("../events/events.api", () => ({
  listUpcomingEvents: vi.fn(),
  createEvent: vi.fn(),
  updateEvent: vi.fn(),
}));

vi.mock("../auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockList = vi.mocked(listUpcomingEvents);
const mockCreate = vi.mocked(createEvent);
const mockUpdate = vi.mocked(updateEvent);
const mockAuth = vi.mocked(useAuth);

const TOKEN_A = "administrator-token-a";
const TOKEN_B = "administrator-token-b";

const eventA: Event = {
  id: "event-123",
  eventCode: "MUSIC001",
  name: "Summer Music Festival",
  venue: "City Arena",
  category: "Music",
  dateTime: new Date(
    2040, 5, 15, 18, 30, 45, 123
  ).toISOString(),
  ticketPrice: "499.99",
  availableSeats: 100,
  createdAt: "2026-12-13T10:00:00.000Z",
  updatedAt: "2026-12-13T10:00:00.000Z",
};

const eventB: Event = {
  ...eventA,
  id: "event-456",
  eventCode: "TECH002",
  name: "Developer Conference",
  venue: "Tech Hub",
  category: "Technology",
  ticketPrice: "999.00",
  availableSeats: 50,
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
  eventId = "event-123",
}: {
  eventId?: string;
}) {
  return (
    <MemoryRouter
      initialEntries={[
        `/admin/events/${eventId}/edit`,
      ]}
    >
      <Routes>
        <Route
          path="/admin"
          element={<h1>Manage Events</h1>}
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

beforeEach(() => {
  vi.resetAllMocks();

  setAuth(TOKEN_A);

  mockList.mockResolvedValue({
    events: [eventB, eventA],
  });
});

describe("Edit Event page loading", () => {
  it("renders the Edit Event heading", () => {
    render(<TestApp />);

    expect(
      screen.getByRole("heading", {
        name: /^edit event$/i,
      })
    ).toBeInTheDocument();
  });

  it("loads events using the administrator token", async () => {
    render(<TestApp />);

    expect(mockList).toHaveBeenCalledTimes(1);
    expect(mockList).toHaveBeenCalledWith(TOKEN_A);

    await screen.findByRole("form", {
      name: /event form/i,
    });
  });

  it("displays a loading state while fetching events", async () => {
    const pending = deferred<EventsResponse>();

    mockList.mockReturnValueOnce(
      pending.promise
    );

    render(<TestApp />);

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(/loading/i);

    expect(
      screen.queryByRole("form", {
        name: /event form/i,
      })
    ).not.toBeInTheDocument();

    await act(async () => {
      pending.resolve({ events: [eventA] });
    });

    expect(
      screen.getByRole("form", {
        name: /event form/i,
      })
    ).toBeInTheDocument();
  });

  it("selects the event matching the route ID", async () => {
    render(<TestApp />);

    expect(
      await screen.findByLabelText(/event name/i)
    ).toHaveValue(eventA.name);

    expect(
      screen.getByLabelText(/event code/i)
    ).toHaveValue(eventA.eventCode);
  });

  it("loads a different event when requested by ID", async () => {
    render(<TestApp eventId="event-456" />);

    expect(
      await screen.findByLabelText(/event name/i)
    ).toHaveValue(eventB.name);

    expect(
      screen.getByLabelText(/event code/i)
    ).toHaveValue(eventB.eventCode);
  });
});

describe("Edit Event form prefilling", () => {
  it("prefills all seven event fields", async () => {
    render(<TestApp />);

    await screen.findByRole("form", {
      name: /event form/i,
    });

    const fields = [
      ["Event Code", "MUSIC001"],
      ["Event Name", "Summer Music Festival"],
      ["Venue", "City Arena"],
      ["Category", "Music"],
      ["Event Date and Time", "2040-06-15T18:30"],
      ["Ticket Price", "499.99"],
      ["Available Seats", "100"],
    ];

    for (const [label, value] of fields) {
      expect(
        screen.getByLabelText(label, {
          exact: false,
        })
      ).toHaveValue(value);
    }
  });

  it("renders the form in edit mode", async () => {
    render(<TestApp />);

    expect(
      await screen.findByRole("button", {
        name: /^save changes$/i,
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("button", {
        name: /^create event$/i,
      })
    ).not.toBeInTheDocument();
  });

  it("prefills zero price and zero seats", async () => {
    mockList.mockResolvedValueOnce({
      events: [
        {
          ...eventA,
          ticketPrice: "0",
          availableSeats: 0,
        },
      ],
    });

    render(<TestApp />);

    await screen.findByRole("form", {
      name: /event form/i,
    });

    expect(
      screen.getByLabelText(/ticket price/i)
    ).toHaveValue("0");

    expect(
      screen.getByLabelText(/available seats/i)
    ).toHaveValue("0");
  });

  it("allows administrators to edit prefilled values", async () => {
    render(<TestApp />);

    const name = await screen.findByLabelText(
      /event name/i
    );

    fireEvent.change(name, {
      target: {
        value: "Updated Music Festival",
      },
    });

    expect(name).toHaveValue(
      "Updated Music Festival"
    );
  });

  it("does not create or update an event on initial load", async () => {
    render(<TestApp />);

    await screen.findByRole("form", {
      name: /event form/i,
    });

    expect(mockCreate).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("returns to Manage Events when cancelled", async () => {
    render(<TestApp />);

    fireEvent.click(
      await screen.findByRole("button", {
        name: /^cancel$/i,
      })
    );

    expect(
      await screen.findByRole("heading", {
        name: /manage events/i,
      })
    ).toBeInTheDocument();

    expect(mockCreate).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});

describe("Edit Event loading errors", () => {
  it("handles an event ID that does not exist", async () => {
    render(<TestApp eventId="missing-event" />);

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(/event.*not found/i);

    expect(
      screen.queryByRole("form", {
        name: /event form/i,
      })
    ).not.toBeInTheDocument();
  });

  it("handles an empty event list", async () => {
    mockList.mockResolvedValueOnce({
      events: [],
    });

    render(<TestApp />);

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(/event.*not found/i);
  });

  it("displays API loading errors", async () => {
    mockList.mockRejectedValueOnce(
      new ApiError(
        500,
        "Unable to retrieve events"
      )
    );

    render(<TestApp />);

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Unable to retrieve events"
    );
  });

  it("allows retry after a loading error", async () => {
    mockList.mockRejectedValueOnce(
      new ApiError(
        500,
        "Unable to retrieve events"
      )
    );

    render(<TestApp />);

    await screen.findByRole("alert");

    fireEvent.click(
      screen.getByRole("button", {
        name: /^retry$/i,
      })
    );

    expect(
      await screen.findByLabelText(/event name/i)
    ).toHaveValue(eventA.name);

    expect(mockList).toHaveBeenCalledTimes(2);

    expect(mockList).toHaveBeenLastCalledWith(
      TOKEN_A
    );

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();
  });

  it("handles a malformed API response", async () => {
    mockList.mockResolvedValueOnce(
      {} as EventsResponse
    );

    render(<TestApp />);

    expect(
      await screen.findByRole("alert")
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("form", {
        name: /event form/i,
      })
    ).not.toBeInTheDocument();
  });

  it("handles an invalid event timestamp safely", async () => {
    mockList.mockResolvedValueOnce({
      events: [
        {
          ...eventA,
          dateTime: "not-a-date",
        },
      ],
    });

    render(<TestApp />);

    expect(
      await screen.findByRole("alert")
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("form", {
        name: /event form/i,
      })
    ).not.toBeInTheDocument();
  });
});

describe("Edit Event session safety", () => {
  it("ignores an old successful response after a session change", async () => {
    const pending = deferred<EventsResponse>();

    mockList.mockReturnValueOnce(
      pending.promise
    );

    const { rerender } = render(<TestApp />);

    const updatedEvent = {
      ...eventA,
      name: "New Session Event",
    };

    mockList.mockResolvedValueOnce({
      events: [updatedEvent],
    });

    setAuth(TOKEN_B);
    rerender(<TestApp />);

    expect(
      await screen.findByLabelText(/event name/i)
    ).toHaveValue("New Session Event");

    await act(async () => {
      pending.resolve({
        events: [eventA],
      });
    });

    expect(
      screen.getByLabelText(/event name/i)
    ).toHaveValue("New Session Event");

    expect(mockList).toHaveBeenLastCalledWith(
      TOKEN_B
    );
  });

  it("ignores an old failed response after a session change", async () => {
    const pending = deferred<EventsResponse>();

    mockList.mockReturnValueOnce(
      pending.promise
    );

    const { rerender } = render(<TestApp />);

    mockList.mockResolvedValueOnce({
      events: [eventA],
    });

    setAuth(TOKEN_B);
    rerender(<TestApp />);

    await screen.findByRole("form", {
      name: /event form/i,
    });

    await act(async () => {
      pending.reject(
        new ApiError(500, "Old session error")
      );
    });

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();

    expect(
      screen.getByLabelText(/event name/i)
    ).toHaveValue(eventA.name);
  });
});

const updateResponse = {
  message: "Event updated successfully",
  event: {
    ...eventA,
    name: "Updated Music Festival",
  },
};

async function renderLoadedEditPage() {
  render(<TestApp />);

  await screen.findByRole("form", {
    name: /event form/i,
  });
}

function changeEventName(
  name = "Updated Music Festival"
) {
  fireEvent.change(
    screen.getByLabelText(/event name/i),
    {
      target: { value: name },
    }
  );
}

function saveChanges() {
  fireEvent.click(
    screen.getByRole("button", {
      name: /^save changes$/i,
    })
  );
}

beforeEach(() => {
  mockUpdate.mockResolvedValue(updateResponse);
});

describe("Edit Event update submission", () => {

  it("enables Save Changes after loading", async () => {
    await renderLoadedEditPage();

    expect(
      screen.getByRole("button", {
        name: /^save changes$/i,
      })
    ).toBeEnabled();
  });

  it("submits the correct token, event ID and payload", async () => {
    await renderLoadedEditPage();

    changeEventName();
    saveChanges();

    expect(mockUpdate).toHaveBeenCalledTimes(1);

    expect(mockUpdate).toHaveBeenCalledWith(
      TOKEN_A,
      eventA.id,
      {
        eventCode: eventA.eventCode,
        name: "Updated Music Festival",
        venue: eventA.venue,
        category: eventA.category,
        dateTime: eventA.dateTime,
        ticketPrice: 499.99,
        availableSeats: 100,
      }
    );

    expect(mockCreate).not.toHaveBeenCalled();

    await screen.findByRole("heading", {
      name: /manage events/i,
    });
  });

  it("returns to Manage Events after a successful update", async () => {
    await renderLoadedEditPage();

    changeEventName();
    saveChanges();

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

  it("prevents submission of invalid event values", async () => {
    await renderLoadedEditPage();

    changeEventName("");
    saveChanges();

    expect(
      screen.getByText("Event name is required.")
    ).toBeInTheDocument();

    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it("preserves original timestamp precision", async () => {
    await renderLoadedEditPage();

    changeEventName();
    saveChanges();

    expect(mockUpdate).toHaveBeenCalledWith(
      TOKEN_A,
      eventA.id,
      expect.objectContaining({
        dateTime: eventA.dateTime,
      })
    );

    await screen.findByRole("heading", {
      name: /manage events/i,
    });
  });

  it("submits a newly selected event date and time", async () => {
    await renderLoadedEditPage();

    fireEvent.change(
      screen.getByLabelText(/event date and time/i),
      {
        target: {
          value: "2040-06-16T19:45",
        },
      }
    );

    mockUpdate.mockResolvedValueOnce({
      ...updateResponse,
      event: {
        ...eventA,
        dateTime: new Date(
          2040, 5, 16, 19, 45
        ).toISOString(),
      },
    });

    saveChanges();

    expect(mockUpdate).toHaveBeenCalledWith(
      TOKEN_A,
      eventA.id,
      expect.objectContaining({
        dateTime: new Date(
          2040, 5, 16, 19, 45
        ).toISOString(),
      })
    );

    await screen.findByRole("heading", {
      name: /manage events/i,
    });
  });

  it("submits zero price and zero available seats", async () => {
    await renderLoadedEditPage();

    fireEvent.change(
      screen.getByLabelText(/ticket price/i),
      { target: { value: "0" } }
    );

    fireEvent.change(
      screen.getByLabelText(/available seats/i),
      { target: { value: "0" } }
    );

    mockUpdate.mockResolvedValueOnce({
      ...updateResponse,
      event: {
        ...eventA,
        ticketPrice: "0",
        availableSeats: 0,
      },
    });

    saveChanges();

    expect(mockUpdate).toHaveBeenCalledWith(
      TOKEN_A,
      eventA.id,
      expect.objectContaining({
        ticketPrice: 0,
        availableSeats: 0,
      })
    );

    await screen.findByRole("heading", {
      name: /manage events/i,
    });
  });
});

describe("Edit Event pending submission safety", () => {
  it("disables form controls while saving", async () => {
    const pending = deferred<typeof updateResponse>();

    mockUpdate.mockReturnValueOnce(pending.promise);

    await renderLoadedEditPage();

    changeEventName();
    saveChanges();

    expect(
      screen.getByRole("button", {
        name: /saving changes/i,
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
      pending.resolve(updateResponse);
    });
  });

  it("prevents duplicate update requests", async () => {
    const pending = deferred<typeof updateResponse>();

    mockUpdate.mockReturnValueOnce(pending.promise);

    await renderLoadedEditPage();

    changeEventName();

    const form = screen.getByRole("form", {
      name: /event form/i,
    });

    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });

    expect(mockUpdate).toHaveBeenCalledTimes(1);

    await act(async () => {
      pending.resolve(updateResponse);
    });
  });

  it("remains on the edit page until the update resolves", async () => {
    const pending = deferred<typeof updateResponse>();

    mockUpdate.mockReturnValueOnce(pending.promise);

    await renderLoadedEditPage();

    changeEventName();
    saveChanges();

    expect(
      screen.getByRole("heading", {
        name: /^edit event$/i,
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", {
        name: /manage events/i,
      })
    ).not.toBeInTheDocument();

    await act(async () => {
      pending.resolve(updateResponse);
    });

    expect(
      screen.getByRole("heading", {
        name: /manage events/i,
      })
    ).toBeInTheDocument();
  });

  it("disables the page back link while saving", async () => {
    const pending = deferred<typeof updateResponse>();

    mockUpdate.mockReturnValueOnce(pending.promise);

    await renderLoadedEditPage();

    changeEventName();
    saveChanges();

    expect(
      screen.queryByRole("link", {
        name: /back to manage events/i,
      })
    ).not.toBeInTheDocument();

    expect(
      screen.getByText(/back to manage events/i)
    ).toHaveAttribute("aria-disabled", "true");

    await act(async () => {
      pending.resolve(updateResponse);
    });
  });
});

describe("Edit Event update errors", () => {
  it("displays duplicate event code errors", async () => {
    mockUpdate.mockRejectedValueOnce(
      new ApiError(409, "Event code already exists")
    );

    await renderLoadedEditPage();

    saveChanges();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent("Event code already exists");

    expect(
      screen.getByRole("button", {
        name: /^save changes$/i,
      })
    ).toBeEnabled();
  });

  it("preserves edited values after a rejected update", async () => {
    mockUpdate.mockRejectedValueOnce(
      new ApiError(400, "Invalid event details")
    );

    await renderLoadedEditPage();

    changeEventName();
    saveChanges();

    await screen.findByRole("alert");

    expect(
      screen.getByLabelText(/event name/i)
    ).toHaveValue("Updated Music Festival");

    expect(
      screen.getByLabelText(/ticket price/i)
    ).toHaveValue("499.99");
  });

  it("allows correction and retry after a duplicate code error", async () => {
    mockUpdate.mockRejectedValueOnce(
      new ApiError(409, "Event code already exists")
    );

    mockUpdate.mockResolvedValueOnce({
      ...updateResponse,
      event: {
        ...updateResponse.event,
        eventCode: "MUSIC002",
      },
    });

    await renderLoadedEditPage();

    changeEventName();
    saveChanges();

    await screen.findByRole("alert");

    fireEvent.change(
      screen.getByLabelText(/event code/i),
      {
        target: { value: "MUSIC002" },
      }
    );

    saveChanges();

    expect(mockUpdate).toHaveBeenCalledTimes(2);

    expect(mockUpdate).toHaveBeenLastCalledWith(
      TOKEN_A,
      eventA.id,
      expect.objectContaining({
        eventCode: "MUSIC002",
      })
    );

    await screen.findByRole("heading", {
      name: /manage events/i,
    });
  });

  it("displays inventory conflict errors", async () => {
    mockUpdate.mockRejectedValueOnce(
      new ApiError(
        409,
        "Use the add-seats endpoint to change available seats."
      )
    );

    await renderLoadedEditPage();

    fireEvent.change(
      screen.getByLabelText(/available seats/i),
      {
        target: { value: "120" },
      }
    );

    saveChanges();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(/add-seats/i);

    expect(
      screen.getByLabelText(/available seats/i)
    ).toHaveValue("120");
  });

  it("displays permission errors", async () => {
    mockUpdate.mockRejectedValueOnce(
      new ApiError(403, "Administrator access required")
    );

    await renderLoadedEditPage();

    saveChanges();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Administrator access required"
    );
  });

  it("handles an event removed after loading", async () => {
    mockUpdate.mockRejectedValueOnce(
      new ApiError(404, "Event not found")
    );

    await renderLoadedEditPage();

    saveChanges();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(/event not found/i);

    expect(
      screen.getByRole("button", {
        name: /^save changes$/i,
      })
    ).toBeDisabled();
  });

  it.each([0, 408, 500])(
    "blocks unsafe retries after an uncertain response with status %i",
    async (status) => {
      mockUpdate.mockRejectedValueOnce(
        new ApiError(status, "Update request failed")
      );

      await renderLoadedEditPage();

      changeEventName();
      saveChanges();

      const alert = await screen.findByRole("alert");

      expect(alert).toHaveTextContent(/uncertain/i);
      expect(alert).toHaveTextContent(/check.*event/i);

      expect(
        screen.getByRole("button", {
          name: /^save changes$/i,
        })
      ).toBeDisabled();

      fireEvent.submit(
        screen.getByRole("form", {
          name: /event form/i,
        })
      );

      expect(mockUpdate).toHaveBeenCalledTimes(1);

      expect(
        screen.getByRole("button", {
          name: /^cancel$/i,
        })
      ).toBeEnabled();
    }
  );

  it("blocks retries after a malformed successful response", async () => {
    mockUpdate.mockResolvedValueOnce(
      {} as typeof updateResponse
    );

    await renderLoadedEditPage();

    saveChanges();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(/uncertain/i);

    expect(
      screen.getByRole("button", {
        name: /^save changes$/i,
      })
    ).toBeDisabled();
  });

  it("rejects a response containing the wrong event ID", async () => {
    mockUpdate.mockResolvedValueOnce({
      ...updateResponse,
      event: {
        ...updateResponse.event,
        id: "wrong-event-id",
      },
    });

    await renderLoadedEditPage();

    saveChanges();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(/uncertain/i);
  });
});

describe("Edit Event update session safety", () => {
  it("ignores an old successful update after a session change", async () => {
    const pending = deferred<typeof updateResponse>();

    mockUpdate.mockReturnValueOnce(pending.promise);

    const { rerender } = render(<TestApp />);

    await screen.findByRole("form", {
      name: /event form/i,
    });

    changeEventName();
    saveChanges();

    expect(mockUpdate).toHaveBeenCalledTimes(1);

    setAuth(TOKEN_B);
    rerender(<TestApp />);

    await screen.findByLabelText(/event name/i);

    await act(async () => {
      pending.resolve(updateResponse);
    });

    expect(
      screen.getByRole("heading", {
        name: /^edit event$/i,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText(/event name/i)
    ).toHaveValue(eventA.name);
  });

  it("ignores an old failed update after a session change", async () => {
    const pending = deferred<typeof updateResponse>();

    mockUpdate.mockReturnValueOnce(pending.promise);

    const { rerender } = render(<TestApp />);

    await screen.findByRole("form", {
      name: /event form/i,
    });

    changeEventName();
    saveChanges();

    expect(mockUpdate).toHaveBeenCalledTimes(1);

    setAuth(TOKEN_B);
    rerender(<TestApp />);

    await screen.findByLabelText(/event name/i);

    await act(async () => {
      pending.reject(
        new ApiError(500, "Old session update error")
      );
    });

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();

    expect(
      screen.getByLabelText(/event name/i)
    ).toHaveValue(eventA.name);
  });

  it("uses the new administrator token after a session change", async () => {
    const { rerender } = render(<TestApp />);

    await screen.findByRole("form", {
      name: /event form/i,
    });

    setAuth(TOKEN_B);
    rerender(<TestApp />);

    await screen.findByRole("form", {
      name: /event form/i,
    });

    mockUpdate.mockResolvedValueOnce(updateResponse);

    changeEventName();
    saveChanges();

    expect(mockUpdate).toHaveBeenCalledWith(
      TOKEN_B,
      eventA.id,
      expect.objectContaining({
        name: "Updated Music Festival",
      })
    );

    await screen.findByRole("heading", {
      name: /manage events/i,
    });
  });

  it("renders Eventora Studio branding and populates Live Event Preview during edit", async () => {
    await renderLoadedEditPage();

    expect(screen.getByText("Eventora Studio")).toBeInTheDocument();

    const preview = screen.getByRole("complementary", {
      name: /live event preview/i,
    });
    expect(within(preview).getByText(eventA.name)).toBeInTheDocument();

    changeEventName();

    expect(
      within(preview).getByText("Updated Music Festival")
    ).toBeInTheDocument();
  });
});
