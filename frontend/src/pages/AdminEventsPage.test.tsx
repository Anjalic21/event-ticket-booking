import {
  act,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AdminEventsPage } from "./AdminEventsPage";
import { listUpcomingEvents } from "../events/events.api";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";

import type { Event, EventsResponse } from "../types/event";
import type { AuthContextValue } from "../auth/auth.context";

vi.mock("../events/events.api", () => ({
  listUpcomingEvents: vi.fn(),
}));

vi.mock("../auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockList = vi.mocked(listUpcomingEvents);
const mockUseAuth = vi.mocked(useAuth);

const TOKEN_A = "admin-token-a";
const TOKEN_B = "admin-token-b";

function setAuth(
  token: string,
  overrides: Partial<AuthContextValue> = {}
) {
  mockUseAuth.mockReturnValue({
    user: {
      id: "admin-1",
      name: "Test Administrator",
      email: "admin@example.com",
      role: "ADMIN",
    },
    token,
    isAuthenticated: true,
    isLoading: false,
    sessionError: null,
    sessionExpiredMessage: null,
    login: vi.fn().mockResolvedValue(true),
    logout: vi.fn(),
    retrySession: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  });
}

const eventA: Event = {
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

const eventB: Event = {
  ...eventA,
  id: "event-2",
  eventCode: "TECH002",
  name: "Developer Conference",
  venue: "Tech Hub",
  category: "Technology",
  ticketPrice: "999",
  availableSeats: 50,
};

const soldOutEvent: Event = {
  ...eventA,
  id: "event-3",
  eventCode: "COMEDY003",
  name: "Comedy Night",
  category: "Comedy",
  ticketPrice: "799",
  availableSeats: 0,
};

function page() {
  return (
    <MemoryRouter initialEntries={["/admin"]}>
      <AdminEventsPage />
    </MemoryRouter>
  );
}

function renderPage() {
  return render(page());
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

beforeEach(() => {
  vi.resetAllMocks();
  setAuth(TOKEN_A);

  mockList.mockResolvedValue({
    events: [eventA, eventB, soldOutEvent],
  });
});

describe("Administrator dashboard loading and navigation", () => {
  it("renders the Manage Events heading", () => {
    mockList.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(
      screen.getByRole("heading", {
        name: /manage events/i,
      })
    ).toBeInTheDocument();
  });

  it("provides navigation to create an event", () => {
    mockList.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(
      screen.getByRole("link", {
        name: /create event/i,
      })
    ).toHaveAttribute("href", "/admin/events/new");
  });

  it("fetches upcoming events using the admin token", async () => {
    renderPage();

    await waitFor(() => {
      expect(mockList).toHaveBeenCalledWith(TOKEN_A);
    });
  });

  it("shows an accessible loading indicator", () => {
    mockList.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.getByRole("status"))
      .toHaveTextContent(/loading/i);
  });

  it("displays all returned events", async () => {
    renderPage();

    expect(
      await screen.findByRole("article", {
        name: eventA.name,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("article", {
        name: eventB.name,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("article", {
        name: soldOutEvent.name,
      })
    ).toBeInTheDocument();
  });

  it("displays event code, category, venue and date", async () => {
    renderPage();

    const card = await screen.findByRole("article", {
      name: eventA.name,
    });

    expect(within(card).getByText("MUSIC001"))
      .toBeInTheDocument();

    expect(within(card).getByText("Music"))
      .toBeInTheDocument();

    expect(within(card).getByText("City Arena"))
      .toBeInTheDocument();

    expect(within(card).getByText(/2040/))
      .toBeInTheDocument();

    expect(within(card).queryByText(eventA.dateTime))
      .not.toBeInTheDocument();
  });

  it("formats ticket prices to two decimal places", async () => {
    renderPage();

    const cardA = await screen.findByRole("article", {
      name: eventA.name,
    });

    const cardB = screen.getByRole("article", {
      name: eventB.name,
    });

    expect(within(cardA).getByText("499.99"))
      .toBeInTheDocument();

    expect(within(cardB).getByText("999.00"))
      .toBeInTheDocument();
  });

  it("displays the available seat count", async () => {
    renderPage();

    const card = await screen.findByRole("article", {
      name: eventA.name,
    });

    expect(within(card).getByText("100"))
      .toBeInTheDocument();
  });

  it("identifies sold out events", async () => {
    renderPage();

    const card = await screen.findByRole("article", {
      name: soldOutEvent.name,
    });

    expect(within(card).getByText(/^sold out$/i))
      .toBeInTheDocument();

    expect(within(card).getByText("0"))
      .toBeInTheDocument();
  });
});

describe("Administrator dashboard statistics and controls", () => {
  it("displays correct event inventory statistics", async () => {
    renderPage();

    const summary = await screen.findByRole("region", {
      name: /event summary/i,
    });

    expect(within(summary).getByText("Total events"))
      .toBeInTheDocument();

    expect(within(summary).getByText("3"))
      .toBeInTheDocument();

    expect(within(summary).getByText("Available seats"))
      .toBeInTheDocument();

    expect(within(summary).getByText("150"))
      .toBeInTheDocument();

    expect(within(summary).getByText("Sold out events"))
      .toBeInTheDocument();

    expect(within(summary).getByText("1"))
      .toBeInTheDocument();
  });

  it("provides an edit link for each event", async () => {
    renderPage();

    const card = await screen.findByRole("article", {
      name: eventA.name,
    });

    expect(
      within(card).getByRole("link", {
        name: /edit/i,
      })
    ).toHaveAttribute(
      "href",
      "/admin/events/event-1/edit"
    );
  });

  it("enables deletion for an upcoming event", async () => {
    renderPage();

    const card = await screen.findByRole("article", {
      name: eventA.name,
    });

    expect(
      within(card).getByRole("button", {
        name: /delete/i,
      })
    ).toBeEnabled();
  });

  it("keeps seat addition disabled until implemented", async () => {
    renderPage();

    const card = await screen.findByRole("article", {
      name: soldOutEvent.name,
    });

    expect(
      within(card).getByRole("button", {
        name: /add seats/i,
      })
    ).toBeDisabled();
  });
});

describe("Administrator dashboard empty and error states", () => {
  it("displays a helpful empty state", async () => {
    mockList.mockResolvedValue({ events: [] });

    renderPage();

    expect(
      await screen.findByText(/no upcoming events/i)
    ).toBeInTheDocument();

    expect(screen.queryAllByRole("article"))
      .toHaveLength(0);

    expect(
      screen.getByRole("link", {
        name: /create event/i,
      })
    ).toBeInTheDocument();
  });

  it("displays an accessible API error", async () => {
    mockList.mockRejectedValue(
      new ApiError(500, "Unable to retrieve events")
    );

    renderPage();

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("Unable to retrieve events");
  });

  it("retries a failed event request", async () => {
    mockList
      .mockRejectedValueOnce(
        new ApiError(500, "Unable to retrieve events")
      )
      .mockResolvedValueOnce({
        events: [eventA],
      });

    const user = userEvent.setup();

    renderPage();

    await screen.findByRole("alert");

    await user.click(
      screen.getByRole("button", { name: /retry/i })
    );

    expect(
      await screen.findByRole("article", {
        name: eventA.name,
      })
    ).toBeInTheDocument();

    expect(mockList).toHaveBeenCalledTimes(2);

    expect(mockList).toHaveBeenLastCalledWith(TOKEN_A);

    expect(screen.queryByRole("alert"))
      .not.toBeInTheDocument();
  });
});

describe("Administrator dashboard session safety", () => {
  it("ignores outdated successful responses after a session change", async () => {
    const pending = deferred<EventsResponse>();

    mockList
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce({
        events: [eventB],
      });

    const view = renderPage();

    await waitFor(() => {
      expect(mockList).toHaveBeenCalledWith(TOKEN_A);
    });

    setAuth(TOKEN_B);

    view.rerender(page());

    await screen.findByRole("article", {
      name: eventB.name,
    });

    await act(async () => {
      pending.resolve({ events: [eventA] });
      await pending.promise;
    });

    expect(
      screen.queryByRole("article", {
        name: eventA.name,
      })
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("article", {
        name: eventB.name,
      })
    ).toBeInTheDocument();

    expect(mockList).toHaveBeenLastCalledWith(TOKEN_B);
  });

  it("ignores outdated errors after a session change", async () => {
    const pending = deferred<EventsResponse>();

    mockList
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce({
        events: [eventB],
      });

    const view = renderPage();

    await waitFor(() => {
      expect(mockList).toHaveBeenCalledWith(TOKEN_A);
    });

    setAuth(TOKEN_B);

    view.rerender(page());

    await screen.findByRole("article", {
      name: eventB.name,
    });

    await act(async () => {
      pending.reject(
        new ApiError(500, "Outdated session error")
      );

      await pending.promise.catch(() => {});
    });

    expect(screen.queryByRole("alert"))
      .not.toBeInTheDocument();

    expect(
      screen.getByRole("article", {
        name: eventB.name,
      })
    ).toBeInTheDocument();
  });
});

async function openDeleteDialog(
  selectedEvent: Event = eventA
) {
  const user = userEvent.setup();

  const card = await screen.findByRole("article", {
    name: selectedEvent.name,
  });

  await user.click(
    within(card).getByRole("button", {
      name: /^delete$/i,
    })
  );

  const dialog = await screen.findByRole("dialog", {
    name: /delete event/i,
  });

  return { user, dialog };
}

describe("Administrator dashboard delete dialog integration", () => {
  it("does not display the dialog initially", async () => {
    renderPage();

    await screen.findByRole("article", {
      name: eventA.name,
    });

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();
  });

  it("opens the delete confirmation dialog", async () => {
    renderPage();

    const { dialog } = await openDeleteDialog();

    expect(dialog).toBeInTheDocument();
  });

  it("displays the correct selected event details", async () => {
    renderPage();

    const { dialog } = await openDeleteDialog(eventB);

    expect(
      within(dialog).getByText(eventB.name)
    ).toBeInTheDocument();

    expect(
      within(dialog).getByText(eventB.eventCode)
    ).toBeInTheDocument();

    expect(
      within(dialog).getByText(eventB.venue)
    ).toBeInTheDocument();

    expect(
      within(dialog).queryByText(eventA.name)
    ).not.toBeInTheDocument();
  });

  it("allows opening the dialog for a sold-out event", async () => {
    renderPage();

    const { dialog } =
      await openDeleteDialog(soldOutEvent);

    expect(
      within(dialog).getByText(soldOutEvent.name)
    ).toBeInTheDocument();

    expect(
      within(dialog).getByText("0")
    ).toBeInTheDocument();
  });

  it("closes the dialog when Keep Event is clicked", async () => {
    renderPage();

    const { user, dialog } =
      await openDeleteDialog();

    await user.click(
      within(dialog).getByRole("button", {
        name: /keep event/i,
      })
    );

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("article", {
        name: eventA.name,
      })
    ).toBeInTheDocument();
  });

  it("closes the dialog using the close button", async () => {
    renderPage();

    const { user, dialog } =
      await openDeleteDialog();

    await user.click(
      within(dialog).getByRole("button", {
        name: /close deletion dialog/i,
      })
    );

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();
  });

  it("closes the dialog when Escape is pressed", async () => {
    renderPage();

    const { user } = await openDeleteDialog();

    await user.keyboard("{Escape}");

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();
  });

  it("preserves the event list when deletion is dismissed", async () => {
    renderPage();

    const { user, dialog } =
      await openDeleteDialog();

    await user.click(
      within(dialog).getByRole("button", {
        name: /keep event/i,
      })
    );

    expect(
      screen.getAllByRole("article")
    ).toHaveLength(3);

    expect(mockList).toHaveBeenCalledTimes(1);
  });

  it("opens a different event after dismissing the first dialog", async () => {
    renderPage();

    const first = await openDeleteDialog(eventA);

    await first.user.click(
      within(first.dialog).getByRole("button", {
        name: /keep event/i,
      })
    );

    const second = await openDeleteDialog(eventB);

    expect(
      within(second.dialog).getByText(eventB.name)
    ).toBeInTheDocument();

    expect(
      within(second.dialog).queryByText(eventA.name)
    ).not.toBeInTheDocument();
  });

  it("keeps confirmation disabled until API integration", async () => {
    renderPage();

    const { dialog } = await openDeleteDialog();

    expect(
      within(dialog).getByRole("button", {
        name: /confirm deletion/i,
      })
    ).toBeDisabled();

    expect(
      within(dialog).getByRole("button", {
        name: /keep event/i,
      })
    ).toBeEnabled();
  });

  it("restores focus to the selected Delete button after dismissal", async () => {
    renderPage();

    const card = await screen.findByRole("article", {
      name: eventA.name,
    });

    const trigger = within(card).getByRole(
      "button",
      { name: /^delete$/i }
    );

    const { user, dialog } =
      await openDeleteDialog();

    await user.click(
      within(dialog).getByRole("button", {
        name: /keep event/i,
      })
    );

    expect(trigger).toHaveFocus();
  });

  it("dismisses the selected dialog after a session change", async () => {
    const view = renderPage();

    await openDeleteDialog();

    setAuth(TOKEN_B);

    view.rerender(page());

    await screen.findByRole("article", {
      name: eventA.name,
    });

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();

    expect(mockList).toHaveBeenLastCalledWith(
      TOKEN_B
    );
  });
});
