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
import { listUpcomingEvents, deleteEvent, addSeats } from "../events/events.api";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";

import type { Event, EventsResponse, DeleteEventResponse, EventMutationResponse } from "../types/event";
import type { AuthContextValue } from "../auth/auth.context";

vi.mock("../events/events.api", () => ({
  listUpcomingEvents: vi.fn(),
  deleteEvent: vi.fn(),
  addSeats: vi.fn(),
}));

vi.mock("../auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockList = vi.mocked(listUpcomingEvents);
const mockDelete = vi.mocked(deleteEvent);
const mockAddSeats = vi.mocked(addSeats);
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

  it("enables seat addition for sold-out events", async () => {
    renderPage();

    const card = await screen.findByRole("article", {
      name: soldOutEvent.name,
    });

    expect(
      within(card).getByRole("button", {
        name: /add seats/i,
      })
    ).toBeEnabled();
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

  it("enables confirmation for the selected event", async () => {
    renderPage();

    const { dialog } = await openDeleteDialog();

    expect(
      within(dialog).getByRole("button", {
        name: /confirm deletion/i,
      })
    ).toBeEnabled();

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

const deleteResponse: DeleteEventResponse = {
  message: "Event deleted successfully",
};

function getDeleteConfirmation(dialog: HTMLElement) {
  return within(dialog).getByRole("button", {
    name: /confirm deletion/i,
  });
}

describe("Administrator event deletion API integration", () => {
  beforeEach(() => {
    mockDelete.mockResolvedValue(deleteResponse);
  });

  it("does not delete an event when the dialog opens", async () => {
    renderPage();

    await openDeleteDialog();

    expect(mockDelete).not.toHaveBeenCalled();
  });

  it("does not delete an event when Keep Event is clicked", async () => {
    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(
      within(dialog).getByRole("button", {
        name: /keep event/i,
      })
    );

    expect(mockDelete).not.toHaveBeenCalled();
  });

  it("sends the correct token and selected event ID", async () => {
    mockList
      .mockResolvedValueOnce({
        events: [eventA, eventB, soldOutEvent],
      })
      .mockResolvedValueOnce({
        events: [eventA, soldOutEvent],
      });

    renderPage();

    const { user, dialog } = await openDeleteDialog(eventB);

    await user.click(getDeleteConfirmation(dialog));

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith(
        TOKEN_A,
        eventB.id
      );
    });

    expect(mockDelete).toHaveBeenCalledTimes(1);
  });

  it("closes the dialog after successful deletion", async () => {
    mockList
      .mockResolvedValueOnce({
        events: [eventA, eventB, soldOutEvent],
      })
      .mockResolvedValueOnce({
        events: [eventB, soldOutEvent],
      });

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    await waitFor(() => {
      expect(
        screen.queryByRole("dialog")
      ).not.toBeInTheDocument();
    });
  });

  it("displays a successful deletion message", async () => {
    mockList
      .mockResolvedValueOnce({
        events: [eventA, eventB, soldOutEvent],
      })
      .mockResolvedValueOnce({
        events: [eventB, soldOutEvent],
      });

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    expect(
      await screen.findByText(deleteResponse.message)
    ).toBeInTheDocument();
  });

  it("refreshes events after successful deletion", async () => {
    mockList
      .mockResolvedValueOnce({
        events: [eventA, eventB, soldOutEvent],
      })
      .mockResolvedValueOnce({
        events: [eventB, soldOutEvent],
      });

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    await waitFor(() => {
      expect(mockList).toHaveBeenCalledTimes(2);
    });

    expect(mockList).toHaveBeenLastCalledWith(TOKEN_A);
  });

  it("removes the deleted event and updates inventory statistics", async () => {
    mockList
      .mockResolvedValueOnce({
        events: [eventA, eventB, soldOutEvent],
      })
      .mockResolvedValueOnce({
        events: [eventB, soldOutEvent],
      });

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    await waitFor(() => {
      expect(
        screen.queryByRole("article", {
          name: eventA.name,
        })
      ).not.toBeInTheDocument();

      expect(screen.getAllByRole("article"))
        .toHaveLength(2);
    });

    const summary = screen.getByRole("region", {
      name: /event summary/i,
    });

    expect(within(summary).getByText("2"))
      .toBeInTheDocument();

    expect(within(summary).getByText("50"))
      .toBeInTheDocument();
  });

  it("disables dismissal and confirmation while deleting", async () => {
    const pending = deferred<DeleteEventResponse>();

    mockDelete.mockReturnValueOnce(pending.promise);

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    expect(
      within(dialog).getByRole("button", {
        name: /deleting/i,
      })
    ).toBeDisabled();

    expect(
      within(dialog).getByRole("button", {
        name: /keep event/i,
      })
    ).toBeDisabled();

    expect(
      within(dialog).getByRole("button", {
        name: /close deletion dialog/i,
      })
    ).toBeDisabled();

    await user.keyboard("{Escape}");

    expect(dialog).toBeInTheDocument();

    mockList.mockResolvedValue({
      events: [eventB, soldOutEvent],
    });

    await act(async () => {
      pending.resolve(deleteResponse);
      await pending.promise;
    });
  });

  it("prevents duplicate deletion requests", async () => {
    const pending = deferred<DeleteEventResponse>();

    mockDelete.mockReturnValueOnce(pending.promise);

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.dblClick(getDeleteConfirmation(dialog));

    expect(mockDelete).toHaveBeenCalledTimes(1);

    mockList.mockResolvedValue({
      events: [eventB, soldOutEvent],
    });

    await act(async () => {
      pending.resolve(deleteResponse);
      await pending.promise;
    });
  });

  it("preserves the event until deletion is confirmed by the server", async () => {
    const pending = deferred<DeleteEventResponse>();

    mockDelete.mockReturnValueOnce(pending.promise);

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    expect(mockDelete).toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole("article", {
        name: eventA.name,
      })
    ).toBeInTheDocument();

    mockList.mockResolvedValue({
      events: [eventB, soldOutEvent],
    });

    await act(async () => {
      pending.resolve(deleteResponse);
      await pending.promise;
    });
  });

  it.each([
    [403, "Administrator permission required"],
    [409, "Cannot delete an event with existing bookings"],
  ])("displays a definite API error with status %i", async (status, message) => {
    mockDelete.mockRejectedValueOnce(
      new ApiError(status, message)
    );

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    expect(
      await within(dialog).findByRole("alert")
    ).toHaveTextContent(message);

    expect(
      screen.getByRole("article", {
        name: eventA.name,
      })
    ).toBeInTheDocument();

    expect(
      within(dialog).getByRole("button", {
        name: /keep event/i,
      })
    ).toBeEnabled();
  });

  it("refreshes the event list when the event no longer exists", async () => {
    mockDelete.mockRejectedValueOnce(
      new ApiError(404, "Event not found")
    );

    mockList
      .mockResolvedValueOnce({
        events: [eventA, eventB, soldOutEvent],
      })
      .mockResolvedValueOnce({
        events: [eventB, soldOutEvent],
      });

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    await waitFor(() => {
      expect(mockList).toHaveBeenCalledTimes(2);

      expect(
        screen.queryByRole("dialog")
      ).not.toBeInTheDocument();

      expect(
        screen.queryByRole("article", {
          name: eventA.name,
        })
      ).not.toBeInTheDocument();
    });

    expect(await screen.findByRole("alert"))
      .toHaveTextContent(/event not found/i);
  });

  it.each([0, 408, 500])(
    "blocks immediate retry after an uncertain outcome with status %i",
    async (status) => {
      mockDelete.mockRejectedValueOnce(
        new ApiError(status, "Unable to confirm deletion")
      );

      renderPage();

      const { user, dialog } = await openDeleteDialog();

      await user.click(getDeleteConfirmation(dialog));

      expect(
        await within(dialog).findByRole("alert")
      ).toHaveTextContent(/uncertain/i);

      expect(getDeleteConfirmation(dialog))
        .toBeDisabled();

      await user.click(getDeleteConfirmation(dialog));

      expect(mockDelete).toHaveBeenCalledTimes(1);

      expect(
        within(dialog).getByRole("button", {
          name: /keep event/i,
        })
      ).toBeEnabled();
    }
  );

  it("refreshes events after dismissing an uncertain deletion", async () => {
    mockDelete.mockRejectedValueOnce(
      new ApiError(500, "Unable to confirm deletion")
    );

    mockList
      .mockResolvedValueOnce({
        events: [eventA, eventB, soldOutEvent],
      })
      .mockResolvedValueOnce({
        events: [eventB, soldOutEvent],
      });

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    await within(dialog).findByRole("alert");

    await user.click(
      within(dialog).getByRole("button", {
        name: /keep event/i,
      })
    );

    await waitFor(() => {
      expect(mockList).toHaveBeenCalledTimes(2);

      expect(
        screen.queryByRole("article", {
          name: eventA.name,
        })
      ).not.toBeInTheDocument();
    });

    expect(mockDelete).toHaveBeenCalledTimes(1);
  });

  it("treats a malformed success response as uncertain", async () => {
    mockDelete.mockResolvedValueOnce(
      {} as DeleteEventResponse
    );

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    expect(
      await within(dialog).findByRole("alert")
    ).toHaveTextContent(/uncertain/i);

    expect(getDeleteConfirmation(dialog))
      .toBeDisabled();

    expect(
      screen.getByRole("article", {
        name: eventA.name,
      })
    ).toBeInTheDocument();
  });

  it("ignores an outdated deletion success after a session change", async () => {
    const pending = deferred<DeleteEventResponse>();

    mockDelete.mockReturnValueOnce(pending.promise);

    const view = renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    expect(mockDelete).toHaveBeenCalledTimes(1);

    mockList.mockResolvedValue({
      events: [eventB],
    });

    setAuth(TOKEN_B);
    view.rerender(page());

    await screen.findByRole("article", {
      name: eventB.name,
    });

    await act(async () => {
      pending.resolve(deleteResponse);
      await pending.promise;
    });

    expect(mockList).toHaveBeenCalledTimes(2);

    expect(mockList).toHaveBeenLastCalledWith(TOKEN_B);

    expect(
      screen.queryByText(deleteResponse.message)
    ).not.toBeInTheDocument();
  });

  it("ignores an outdated deletion error after a session change", async () => {
    const pending = deferred<DeleteEventResponse>();

    mockDelete.mockReturnValueOnce(pending.promise);

    const view = renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    expect(mockDelete).toHaveBeenCalledTimes(1);

    mockList.mockResolvedValue({
      events: [eventB],
    });

    setAuth(TOKEN_B);
    view.rerender(page());

    await screen.findByRole("article", {
      name: eventB.name,
    });

    await act(async () => {
      pending.reject(
        new ApiError(500, "Outdated deletion error")
      );

      await pending.promise.catch(() => {});
    });

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();

    expect(mockList).toHaveBeenCalledTimes(2);
  });
});

describe("Administrator event deletion safety regression", () => {
  beforeEach(() => {
    mockDelete.mockResolvedValue(deleteResponse);
  });

  it("reports refresh failure after successful deletion", async () => {
    mockList
      .mockResolvedValueOnce({
        events: [eventA, eventB, soldOutEvent],
      })
      .mockRejectedValueOnce(
        new ApiError(500, "Unable to refresh events")
      );

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(/deletion was successful/i);

    expect(
      screen.getByText(deleteResponse.message)
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("dialog")
    ).not.toBeInTheDocument();

    expect(mockDelete).toHaveBeenCalledTimes(1);
  });

  it("retries inventory retrieval without repeating deletion", async () => {
    mockList
      .mockResolvedValueOnce({
        events: [eventA, eventB, soldOutEvent],
      })
      .mockRejectedValueOnce(
        new ApiError(500, "Unable to refresh events")
      )
      .mockResolvedValueOnce({
        events: [eventB, soldOutEvent],
      });

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    await screen.findByRole("alert");

    await user.click(
      screen.getByRole("button", { name: /retry/i })
    );

    await screen.findByRole("article", {
      name: eventB.name,
    });

    expect(
      screen.queryByRole("article", {
        name: eventA.name,
      })
    ).not.toBeInTheDocument();

    expect(mockDelete).toHaveBeenCalledTimes(1);
    expect(mockList).toHaveBeenCalledTimes(3);
    expect(mockList).toHaveBeenLastCalledWith(TOKEN_A);

    expect(
      screen.queryByRole("alert")
    ).not.toBeInTheDocument();
  });

  it("prevents further deletion while inventory is refreshing", async () => {
    const refresh = deferred<EventsResponse>();

    mockList
      .mockResolvedValueOnce({
        events: [eventA, eventB, soldOutEvent],
      })
      .mockReturnValueOnce(refresh.promise);

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    expect(
      await screen.findByText(/loading events/i)
    ).toBeInTheDocument();

    expect(
      screen.queryAllByRole("button", {
        name: /^delete$/i,
      })
    ).toHaveLength(0);

    expect(mockDelete).toHaveBeenCalledTimes(1);

    await act(async () => {
      refresh.resolve({
        events: [eventB, soldOutEvent],
      });

      await refresh.promise;
    });

    expect(
      await screen.findByRole("article", {
        name: eventB.name,
      })
    ).toBeInTheDocument();
  });

  it("displays the empty state after deleting the final event", async () => {
    mockList
      .mockResolvedValueOnce({
        events: [eventA],
      })
      .mockResolvedValueOnce({
        events: [],
      });

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    expect(
      await screen.findByText(/no upcoming events/i)
    ).toBeInTheDocument();

    expect(
      screen.queryAllByRole("article")
    ).toHaveLength(0);

    const summary = screen.getByRole("region", {
      name: /event summary/i,
    });

    expect(
      within(summary).getAllByText("0")
    ).toHaveLength(3);

    expect(mockDelete).toHaveBeenCalledTimes(1);
  });

  it("requires a successful refresh before another uncertain deletion attempt", async () => {
    mockDelete.mockRejectedValueOnce(
      new ApiError(500, "Unable to confirm deletion")
    );

    mockList
      .mockResolvedValueOnce({
        events: [eventA, eventB, soldOutEvent],
      })
      .mockRejectedValueOnce(
        new ApiError(500, "Unable to refresh events")
      )
      .mockResolvedValueOnce({
        events: [eventA, eventB, soldOutEvent],
      });

    renderPage();

    const { user, dialog } = await openDeleteDialog();

    await user.click(getDeleteConfirmation(dialog));

    await within(dialog).findByRole("alert");

    await user.click(
      within(dialog).getByRole("button", {
        name: /keep event/i,
      })
    );

    const retry = await screen.findByRole("button", {
      name: /retry/i,
    });

    expect(
      screen.queryAllByRole("button", {
        name: /^delete$/i,
      })
    ).toHaveLength(0);

    await user.click(retry);

    await screen.findByRole("article", {
      name: eventA.name,
    });

    const reopened = await openDeleteDialog();

    expect(
      getDeleteConfirmation(reopened.dialog)
    ).toBeEnabled();

    expect(mockDelete).toHaveBeenCalledTimes(1);
    expect(mockList).toHaveBeenCalledTimes(3);
  });

  it("uses the new administrator token for deletion after a session change", async () => {
    const view = renderPage();

    await screen.findByRole("article", {
      name: eventA.name,
    });

    setAuth(TOKEN_B);

    view.rerender(page());

    await waitFor(() => {
      expect(mockList).toHaveBeenLastCalledWith(TOKEN_B);
    });

    const { user, dialog } = await openDeleteDialog(eventB);

    mockList.mockResolvedValue({
      events: [eventA, soldOutEvent],
    });

    await user.click(getDeleteConfirmation(dialog));

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith(
        TOKEN_B,
        eventB.id
      );
    });

    expect(mockDelete).toHaveBeenCalledTimes(1);

    expect(
      await screen.findByText(deleteResponse.message)
    ).toBeInTheDocument();

    expect(mockList).toHaveBeenLastCalledWith(TOKEN_B);
  });
});

const addSeatsResponse: EventMutationResponse = {
  message: "Seats added successfully",
  event: {
    ...eventA,
    availableSeats: 125,
  },
};

async function openAddSeatsDialog(
  selectedEvent: Event = eventA
) {
  const user = userEvent.setup();

  const card = await screen.findByRole("article", {
    name: selectedEvent.name,
  });

  await user.click(
    within(card).getByRole("button", {
      name: /^add seats$/i,
    })
  );

  const dialog = await screen.findByRole("dialog", {
    name: /^add seats$/i,
  });

  return { user, dialog };
}

function getAddSeatsConfirmation(
  dialog: HTMLElement
) {
  return within(dialog).getByRole("button", {
    name: /^add seats$/i,
  });
}

async function enterSeatQuantity(
  user: ReturnType<typeof userEvent.setup>,
  dialog: HTMLElement,
  quantity: string
) {
  const input = within(dialog).getByRole("textbox", {
    name: /number of seats to add/i,
  });

  await user.clear(input);
  await user.type(input, quantity);
}

describe("Administrator Add Seats integration", () => {
  beforeEach(() => {
    mockAddSeats.mockResolvedValue(addSeatsResponse);
  });

  it("does not display the Add Seats dialog initially", async () => {
    renderPage();

    await screen.findByRole("article", {
      name: eventA.name,
    });

    expect(
      screen.queryByRole("dialog", {
        name: /^add seats$/i,
      })
    ).not.toBeInTheDocument();

    expect(mockAddSeats).not.toHaveBeenCalled();
  });

  it("opens the dialog for the selected event", async () => {
    renderPage();

    const { dialog } =
      await openAddSeatsDialog(eventB);

    expect(
      within(dialog).getByText(eventB.name)
    ).toBeInTheDocument();

    expect(mockAddSeats).not.toHaveBeenCalled();
  });

  it("allows replenishing sold-out events", async () => {
    renderPage();

    const { dialog } =
      await openAddSeatsDialog(soldOutEvent);

    expect(
      getAddSeatsConfirmation(dialog)
    ).toBeEnabled();

    expect(
      within(dialog).getByTestId(
        "projected-available-seats"
      )
    ).toHaveTextContent(/^1$/);
  });

  it("cancels without making an API request", async () => {
    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await user.click(
      within(dialog).getByRole("button", {
        name: /^cancel$/i,
      })
    );

    expect(dialog).not.toBeInTheDocument();
    expect(mockAddSeats).not.toHaveBeenCalled();
    expect(mockList).toHaveBeenCalledTimes(1);
  });

  it("submits the correct token, event ID and quantity", async () => {
    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await enterSeatQuantity(user, dialog, "25");

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    expect(mockAddSeats).toHaveBeenCalledOnce();

    expect(mockAddSeats).toHaveBeenCalledWith(
      TOKEN_A,
      eventA.id,
      { seatCount: 25 }
    );
  });

  it("refreshes inventory and displays success after addition", async () => {
    mockList.mockResolvedValueOnce({
      events: [eventA, eventB, soldOutEvent],
    });

    mockList.mockResolvedValueOnce({
      events: [
        addSeatsResponse.event,
        eventB,
        soldOutEvent,
      ],
    });

    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await enterSeatQuantity(user, dialog, "25");

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    await waitFor(() => {
      expect(dialog).not.toBeInTheDocument();
    });

    expect(
      await screen.findByText(
        addSeatsResponse.message
      )
    ).toBeInTheDocument();

    const card = await screen.findByRole("article", {
      name: eventA.name,
    });

    expect(
      within(card).getByText("125")
    ).toBeInTheDocument();

    const summary = screen.getByRole("region", {
      name: /event summary/i,
    });

    expect(
      within(summary).getByText("175")
    ).toBeInTheDocument();

    expect(mockList).toHaveBeenCalledTimes(2);
    expect(mockList).toHaveBeenLastCalledWith(TOKEN_A);
  });

  it("updates the sold-out badge and summary after replenishment", async () => {
    const replenished = {
      ...soldOutEvent,
      availableSeats: 10,
    };

    mockAddSeats.mockResolvedValue({
      message: "Seats added successfully",
      event: replenished,
    });

    mockList.mockResolvedValueOnce({
      events: [eventA, eventB, soldOutEvent],
    });

    mockList.mockResolvedValueOnce({
      events: [eventA, eventB, replenished],
    });

    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog(soldOutEvent);

    await enterSeatQuantity(user, dialog, "10");

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    await waitFor(() => {
      expect(dialog).not.toBeInTheDocument();
    });

    const card = await screen.findByRole("article", {
      name: soldOutEvent.name,
    });

    expect(
      within(card).getByText(/^available$/i)
    ).toBeInTheDocument();

    expect(
      within(card).getByText("10")
    ).toBeInTheDocument();

    const summary = screen.getByRole("region", {
      name: /event summary/i,
    });

    expect(
      within(summary).getByText("160")
    ).toBeInTheDocument();

    expect(
      within(summary).getByText("0")
    ).toBeInTheDocument();
  });

  it("prevents duplicate submissions while pending", async () => {
    const pending = deferred<EventMutationResponse>();

    mockAddSeats.mockReturnValue(pending.promise);

    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await user.dblClick(
      getAddSeatsConfirmation(dialog)
    );

    expect(mockAddSeats).toHaveBeenCalledOnce();

    expect(
      within(dialog).getByRole("button", {
        name: /adding seats/i,
      })
    ).toBeDisabled();

    expect(
      within(dialog).getByRole("textbox")
    ).toBeDisabled();

    await act(async () => {
      pending.resolve(addSeatsResponse);
    });
  });

  it("prevents dismissal while addition is pending", async () => {
    const pending = deferred<EventMutationResponse>();

    mockAddSeats.mockReturnValue(pending.promise);

    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    await user.keyboard("{Escape}");

    expect(dialog).toBeInTheDocument();

    expect(
      within(dialog).getByRole("button", {
        name: /^cancel$/i,
      })
    ).toBeDisabled();

    expect(
      within(dialog).getByRole("button", {
        name: /close add seats dialog/i,
      })
    ).toBeDisabled();

    await act(async () => {
      pending.resolve(addSeatsResponse);
    });
  });

  it.each([
    [403, "Administrator access required"],
    [409, "Adding seats would exceed capacity"],
  ])("handles definite API error %i", async (status, message) => {
    mockAddSeats.mockRejectedValue(
      new ApiError(status, message)
    );

    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    expect(
      await within(dialog).findByRole("alert")
    ).toHaveTextContent(message);

    expect(
      getAddSeatsConfirmation(dialog)
    ).toBeEnabled();

    expect(mockList).toHaveBeenCalledTimes(1);
  });

  it("refreshes events when the selected event no longer exists", async () => {
    mockAddSeats.mockRejectedValue(
      new ApiError(404, "Event not found")
    );

    mockList.mockResolvedValueOnce({
      events: [eventA, eventB, soldOutEvent],
    });

    mockList.mockResolvedValueOnce({
      events: [eventB, soldOutEvent],
    });

    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    await waitFor(() => {
      expect(dialog).not.toBeInTheDocument();
    });

    expect(
      await screen.findByText("Event not found")
    ).toBeInTheDocument();

    await screen.findByRole("article", {
      name: eventB.name,
    });

    expect(
      screen.queryByRole("article", {
        name: eventA.name,
      })
    ).not.toBeInTheDocument();

    expect(mockList).toHaveBeenCalledTimes(2);
  });

  it.each([0, 408, 500])(
    "blocks immediate resubmission after uncertain error %i",
    async (status) => {
      mockAddSeats.mockRejectedValue(
        new ApiError(status, "Unable to confirm addition")
      );

      renderPage();

      const { user, dialog } =
        await openAddSeatsDialog();

      await user.click(
        getAddSeatsConfirmation(dialog)
      );

      expect(
        await within(dialog).findByRole("alert")
      ).toHaveTextContent(/outcome is uncertain/i);

      expect(
        getAddSeatsConfirmation(dialog)
      ).toBeDisabled();

      await user.click(
        getAddSeatsConfirmation(dialog)
      );

      expect(mockAddSeats).toHaveBeenCalledOnce();
      expect(mockList).toHaveBeenCalledTimes(1);
    }
  );

  it("refreshes inventory when an uncertain dialog is closed", async () => {
    mockAddSeats.mockRejectedValue(
      new ApiError(500, "Unable to confirm addition")
    );

    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    await within(dialog).findByRole("alert");

    await user.click(
      within(dialog).getByRole("button", {
        name: /^cancel$/i,
      })
    );

    await waitFor(() => {
      expect(dialog).not.toBeInTheDocument();
      expect(mockList).toHaveBeenCalledTimes(2);
    });

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(/outcome is uncertain/i);

    expect(mockAddSeats).toHaveBeenCalledOnce();
  });

  it("treats malformed success responses as uncertain", async () => {
    mockAddSeats.mockResolvedValue({
      ...addSeatsResponse,
      event: {
        ...addSeatsResponse.event,
        id: "wrong-event-id",
      },
    });

    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    expect(
      await within(dialog).findByRole("alert")
    ).toHaveTextContent(/outcome is uncertain/i);

    expect(
      getAddSeatsConfirmation(dialog)
    ).toBeDisabled();
  });

  it("prevents opening Delete while Add Seats is open", async () => {
    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    const card = screen.getByRole("article", {
      name: eventB.name,
    });

    await user.click(
      within(card).getByRole("button", {
        name: /^delete$/i,
      })
    );

    expect(dialog).toBeInTheDocument();

    expect(
      screen.queryByRole("dialog", {
        name: /delete event/i,
      })
    ).not.toBeInTheDocument();

    expect(mockDelete).not.toHaveBeenCalled();
  });

  it("prevents opening Add Seats while Delete is open", async () => {
    renderPage();

    const { user, dialog } =
      await openDeleteDialog();

    const card = screen.getByRole("article", {
      name: eventB.name,
    });

    await user.click(
      within(card).getByRole("button", {
        name: /^add seats$/i,
      })
    );

    expect(dialog).toBeInTheDocument();

    expect(
      screen.queryByRole("dialog", {
        name: /^add seats$/i,
      })
    ).not.toBeInTheDocument();

    expect(mockAddSeats).not.toHaveBeenCalled();
  });

  it("ignores an outdated addition response after session change", async () => {
    const pending = deferred<EventMutationResponse>();

    mockAddSeats.mockReturnValue(pending.promise);

    const view = renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    setAuth(TOKEN_B);

    mockList.mockResolvedValue({
      events: [eventB],
    });

    view.rerender(page());

    await screen.findByRole("article", {
      name: eventB.name,
    });

    await act(async () => {
      pending.resolve(addSeatsResponse);
    });

    expect(
      screen.queryByText(addSeatsResponse.message)
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("article", {
        name: eventA.name,
      })
    ).not.toBeInTheDocument();

    expect(mockList).toHaveBeenCalledTimes(2);
    expect(mockList).toHaveBeenLastCalledWith(TOKEN_B);
  });
});

describe("Administrator seat addition safety regression", () => {
  beforeEach(() => {
    mockAddSeats.mockResolvedValue(addSeatsResponse);
  });

  it("preserves successful addition feedback when inventory refresh fails", async () => {
    mockList.mockResolvedValueOnce({
      events: [eventA, eventB, soldOutEvent],
    });

    mockList.mockRejectedValueOnce(
      new ApiError(500, "Unable to retrieve events")
    );

    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await enterSeatQuantity(user, dialog, "25");

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      /seat addition was successful/i
    );

    expect(
      screen.getByText(addSeatsResponse.message)
    ).toBeInTheDocument();

    expect(dialog).not.toBeInTheDocument();
    expect(mockAddSeats).toHaveBeenCalledOnce();
  });

  it("retries only inventory retrieval after successful addition", async () => {
    mockList.mockResolvedValueOnce({
      events: [eventA, eventB, soldOutEvent],
    });

    mockList.mockRejectedValueOnce(
      new ApiError(500, "Unable to retrieve events")
    );

    mockList.mockResolvedValueOnce({
      events: [
        addSeatsResponse.event,
        eventB,
        soldOutEvent,
      ],
    });

    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await enterSeatQuantity(user, dialog, "25");

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    await screen.findByRole("alert");

    await user.click(
      screen.getByRole("button", {
        name: /retry/i,
      })
    );

    const card = await screen.findByRole("article", {
      name: eventA.name,
    });

    expect(
      within(card).getByText("125")
    ).toBeInTheDocument();

    expect(mockList).toHaveBeenCalledTimes(3);
    expect(mockAddSeats).toHaveBeenCalledOnce();
  });

  it("hides stale inventory controls during post-addition refresh", async () => {
    const refresh = deferred<EventsResponse>();

    mockList.mockResolvedValueOnce({
      events: [eventA, eventB, soldOutEvent],
    });

    mockList.mockReturnValueOnce(refresh.promise);

    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    await waitFor(() => {
      expect(dialog).not.toBeInTheDocument();
      expect(mockList).toHaveBeenCalledTimes(2);
    });

    expect(
      screen.queryAllByRole("button", {
        name: /^add seats$/i,
      })
    ).toHaveLength(0);

    expect(
      screen.queryAllByRole("button", {
        name: /^delete$/i,
      })
    ).toHaveLength(0);

    await act(async () => {
      refresh.resolve({
        events: [
          addSeatsResponse.event,
          eventB,
          soldOutEvent,
        ],
      });
    });

    expect(
      await screen.findByRole("article", {
        name: eventA.name,
      })
    ).toBeInTheDocument();

    expect(mockAddSeats).toHaveBeenCalledOnce();
  });

  it("accepts valid server inventory changed by concurrent activity", async () => {
    const updatedEvent = {
      ...eventA,
      availableSeats: 120,
    };

    mockAddSeats.mockResolvedValue({
      message: "Seats added successfully",
      event: updatedEvent,
    });

    mockList.mockResolvedValueOnce({
      events: [eventA, eventB, soldOutEvent],
    });

    mockList.mockResolvedValueOnce({
      events: [updatedEvent, eventB, soldOutEvent],
    });

    renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await enterSeatQuantity(user, dialog, "25");

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    await waitFor(() => {
      expect(dialog).not.toBeInTheDocument();
    });

    const card = await screen.findByRole("article", {
      name: eventA.name,
    });

    expect(
      within(card).getByText("120")
    ).toBeInTheDocument();

    expect(
      screen.getByText("Seats added successfully")
    ).toBeInTheDocument();
  });

  it.each([-1, 1.5, 2147483648])(
    "rejects malformed returned inventory %s",
    async (availableSeats) => {
      mockAddSeats.mockResolvedValue({
        ...addSeatsResponse,
        event: {
          ...addSeatsResponse.event,
          availableSeats,
        },
      });

      renderPage();

      const { user, dialog } =
        await openAddSeatsDialog();

      await user.click(
        getAddSeatsConfirmation(dialog)
      );

      expect(
        await within(dialog).findByRole("alert")
      ).toHaveTextContent(
        /outcome is uncertain/i
      );

      expect(
        getAddSeatsConfirmation(dialog)
      ).toBeDisabled();

      expect(mockAddSeats).toHaveBeenCalledOnce();
      expect(mockList).toHaveBeenCalledTimes(1);
    }
  );

  it("ignores an outdated rejected addition after session change", async () => {
    const pending = deferred<EventMutationResponse>();

    mockAddSeats.mockReturnValue(pending.promise);

    const view = renderPage();

    const { user, dialog } =
      await openAddSeatsDialog();

    await user.click(
      getAddSeatsConfirmation(dialog)
    );

    setAuth(TOKEN_B);

    mockList.mockResolvedValue({
      events: [eventB],
    });

    view.rerender(page());

    await screen.findByRole("article", {
      name: eventB.name,
    });

    await act(async () => {
      pending.reject(
        new ApiError(500, "Outdated addition failure")
      );
    });

    expect(
      screen.queryByText(/outdated addition failure/i)
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("dialog", {
        name: /^add seats$/i,
      })
    ).not.toBeInTheDocument();

    expect(mockList).toHaveBeenCalledTimes(2);
    expect(mockList).toHaveBeenLastCalledWith(TOKEN_B);
  });

  it("renders Eventora Studio branding, decorative category artwork on admin cards, and empty-state creation CTA", async () => {
    mockList
      .mockResolvedValueOnce({ events: [eventA] })
      .mockResolvedValueOnce({ events: [] });

    const { rerender } = renderPage();

    expect(screen.getByText("Eventora Studio")).toBeInTheDocument();

    const card = await screen.findByRole("article", {
      name: eventA.name,
    });
    const poster = card.querySelector("img");
    expect(poster).toBeInTheDocument();
    expect(poster).toHaveAttribute("alt", "");
    expect(poster).toHaveAttribute("aria-hidden", "true");

    setAuth(TOKEN_B);
    rerender(page());

    const emptyCreateCta = await screen.findByRole("link", {
      name: /create your first event/i,
    });
    expect(emptyCreateCta).toHaveAttribute("href", "/admin/events/new");
  });
});
