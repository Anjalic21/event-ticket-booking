import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { EventsPage } from "./EventsPage";
import { listUpcomingEvents, searchEvents } from "../events/events.api";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import type { AuthContextValue } from "../auth/auth.context";
import type { Event } from "../types/event";

vi.mock("../events/events.api", () => ({
  listUpcomingEvents: vi.fn(),
  searchEvents: vi.fn(),
}));

vi.mock("../auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockListUpcomingEvents = vi.mocked(listUpcomingEvents);
const mockSearchEvents = vi.mocked(searchEvents);
const mockUseAuth = vi.mocked(useAuth);

const TOKEN_A = "search-test-token-a";
const TOKEN_B = "search-test-token-b";

function setAuth(token: string, overrides: Partial<AuthContextValue> = {}) {
  mockUseAuth.mockReturnValue({
    user: {
      id: "user-1",
      name: "Alice Johnson",
      email: "alice@example.com",
      role: "USER",
    },
    token,
    isAuthenticated: true,
    isLoading: false,
    sessionError: null,
    sessionExpiredMessage: null,
    login: vi.fn().mockResolvedValue(true),
    logout: vi.fn(),
    retrySession: vi.fn(),
    ...overrides,
  });
}

// ---------------------------------------------------------------------------
// Deferred promise helper
// ---------------------------------------------------------------------------

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// ---------------------------------------------------------------------------
// Deterministic event fixtures
// ---------------------------------------------------------------------------

const FUTURE_DATE_1 = "2040-06-15T10:00:00.000Z";
const FUTURE_DATE_2 = "2040-07-20T14:30:00.000Z";

const eventA: Event = {
  id: "event-1",
  eventCode: "MUSIC001",
  name: "Summer Music Festival",
  venue: "City Arena",
  category: "Music",
  dateTime: FUTURE_DATE_1,
  ticketPrice: "499.99",
  availableSeats: 120,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const eventB: Event = {
  id: "event-2",
  eventCode: "TECH002",
  name: "Developer Conference",
  venue: "Tech Hub",
  category: "Technology",
  dateTime: FUTURE_DATE_2,
  ticketPrice: "1200.00",
  availableSeats: 50,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const eventC: Event = {
  id: "event-3",
  eventCode: "ART003",
  name: "Art Gala",
  venue: "City Gallery",
  category: "Art",
  dateTime: FUTURE_DATE_2,
  ticketPrice: "50.00",
  availableSeats: 30,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function renderEventsPage() {
  return render(<EventsPage />);
}

async function waitForInitialLoad() {
  await waitFor(() =>
    expect(screen.queryByRole("status")).not.toBeInTheDocument()
  );
}

async function openAdvancedFilters(user: ReturnType<typeof userEvent.setup>) {
  const toggle = screen.getByRole("button", { name: /advanced filters/i });
  if (toggle.getAttribute("aria-expanded") !== "true") {
    await user.click(toggle);
  }
}

// ===========================================================================
// 1. Filter controls
// ===========================================================================

describe("EventsPage — filter controls", () => {
  beforeEach(() => {
    setAuth(TOKEN_A);
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });
  });

  it("renders an accessible Name filter input", async () => {
    renderEventsPage();
    await waitForInitialLoad();
    expect(screen.getByRole("textbox", { name: /name/i })).toBeInTheDocument();
  });

  it("keeps advanced filter inputs collapsed by default", async () => {
    renderEventsPage();
    await waitForInitialLoad();

    expect(
      screen.getByRole("button", { name: /advanced filters/i })
    ).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("textbox", { name: /venue/i })
    ).not.toBeInTheDocument();
  });

  it("renders an accessible Venue filter input", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);
    expect(screen.getByRole("textbox", { name: /venue/i })).toBeInTheDocument();
  });

  it("renders an accessible Category filter input", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);
    expect(
      screen.getByRole("textbox", { name: /category/i })
    ).toBeInTheDocument();
  });

  it("renders an accessible Start Date filter input", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);
    expect(screen.getByLabelText(/start date/i)).toBeInTheDocument();
  });

  it("renders an accessible End Date filter input", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);
    expect(screen.getByLabelText(/end date/i)).toBeInTheDocument();
  });

  it("renders an accessible Minimum Price filter input", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);
    expect(screen.getByLabelText(/min(imum)? price/i)).toBeInTheDocument();
  });

  it("renders an accessible Maximum Price filter input", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);
    expect(screen.getByLabelText(/max(imum)? price/i)).toBeInTheDocument();
  });

  it("renders an Apply Filters button", async () => {
    renderEventsPage();
    await waitForInitialLoad();
    expect(
      screen.getByRole("button", { name: /apply filters/i })
    ).toBeInTheDocument();
  });

  it("renders a Clear Filters button", async () => {
    renderEventsPage();
    await waitForInitialLoad();
    expect(
      screen.getByRole("button", { name: /clear filters/i })
    ).toBeInTheDocument();
  });
});

// ===========================================================================
// 2. Search behaviour
// ===========================================================================

describe("EventsPage — search behaviour", () => {
  beforeEach(() => {
    setAuth(TOKEN_A);
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });
  });

  it("initially loads upcoming events using listUpcomingEvents", async () => {
    renderEventsPage();
    await waitFor(() => {
      expect(mockListUpcomingEvents).toHaveBeenCalledWith(TOKEN_A);
    });
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("does not trigger a search when filter fields are edited without submitting", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");

    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("calls searchEvents with the correct token and name filter on submit", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockResolvedValue({ events: [eventA] });

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        TOKEN_A,
        expect.objectContaining({ name: "Music" })
      );
    });
  });

  it("calls searchEvents with the correct venue filter on submit", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockResolvedValue({ events: [eventA] });

    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(
      screen.getByRole("textbox", { name: /venue/i }),
      "City Arena"
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        TOKEN_A,
        expect.objectContaining({ venue: "City Arena" })
      );
    });
  });

  it("calls searchEvents with the correct category filter on submit", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockResolvedValue({ events: [eventA] });

    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(
      screen.getByRole("textbox", { name: /category/i }),
      "Music"
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        TOKEN_A,
        expect.objectContaining({ category: "Music" })
      );
    });
  });

  it("combines all seven filters when all fields are filled", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockResolvedValue({ events: [eventA] });

    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Festival");
    await user.type(
      screen.getByRole("textbox", { name: /venue/i }),
      "City Arena"
    );
    await user.type(
      screen.getByRole("textbox", { name: /category/i }),
      "Music"
    );
    await user.type(screen.getByLabelText(/start date/i), "2040-06-01");
    await user.type(screen.getByLabelText(/end date/i), "2040-06-30");
    await user.type(screen.getByLabelText(/min(imum)? price/i), "100");
    await user.type(screen.getByLabelText(/max(imum)? price/i), "999");

    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledTimes(1);
      const [calledToken, calledFilters] = mockSearchEvents.mock.calls[0]!;
      expect(calledToken).toBe(TOKEN_A);
      expect(calledFilters.name).toBe("Festival");
      expect(calledFilters.venue).toBe("City Arena");
      expect(calledFilters.category).toBe("Music");
      expect(calledFilters.minPrice).toBe("100");
      expect(calledFilters.maxPrice).toBe("999");
      expect(calledFilters.startDate).toBeDefined();
      expect(calledFilters.endDate).toBeDefined();
    });
  });

  it("trims whitespace from text filter values before submitting", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockResolvedValue({ events: [eventA] });

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(
      screen.getByRole("textbox", { name: /name/i }),
      "  Festival  "
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        TOKEN_A,
        expect.objectContaining({ name: "Festival" })
      );
    });
  });

  it("omits blank filter fields from the search call", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockResolvedValue({ events: [eventA] });

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      const [, filters] = mockSearchEvents.mock.calls[0]!;
      expect(filters.name).toBe("Music");
      expect(filters.venue).toBeUndefined();
      expect(filters.category).toBeUndefined();
    });
  });

  it("preserves zero-value price filters", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockResolvedValue({ events: [eventA] });

    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "0");
    await user.type(screen.getByLabelText(/max(imum)? price/i), "0");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      const [, filters] = mockSearchEvents.mock.calls[0]!;
      expect(filters.minPrice).toBe("0");
      expect(filters.maxPrice).toBe("0");
    });
  });

  it("displays search results instead of the original upcoming events list", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockResolvedValue({ events: [eventB] });

    renderEventsPage();
    await screen.findByText("Summer Music Festival");
    await openAdvancedFilters(user);

    await user.type(
      screen.getByRole("textbox", { name: /name/i }),
      "Developer"
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByText("Developer Conference")).toBeInTheDocument();
    expect(
      screen.queryByText("Summer Music Festival")
    ).not.toBeInTheDocument();
  });

  it("displays a loading indicator while a search request is pending", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockReturnValue(new Promise(() => {}));

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/loading/i);
  });

  it("displays a meaningful no-results state when the search returns no events", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockResolvedValue({ events: [] });

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(
      screen.getByRole("textbox", { name: /name/i }),
      "Nonexistent"
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(
      await screen.findByText(/no (events|results)/i)
    ).toBeInTheDocument();
  });

  it("resets all filter fields and reloads upcoming events when Clear Filters is clicked", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockResolvedValue({ events: [eventB] });
    mockListUpcomingEvents
      .mockResolvedValueOnce({ events: [eventA] })
      .mockResolvedValueOnce({ events: [eventA] });

    renderEventsPage();
    await screen.findByText("Summer Music Festival");
    await openAdvancedFilters(user);

    await user.type(
      screen.getByRole("textbox", { name: /name/i }),
      "Developer"
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));
    await screen.findByText("Developer Conference");

    await user.click(screen.getByRole("button", { name: /clear filters/i }));

    await screen.findByText("Summer Music Festival");

    expect(screen.getByRole("textbox", { name: /name/i })).toHaveValue("");
    expect(screen.getByRole("textbox", { name: /venue/i })).toHaveValue("");
    expect(screen.getByRole("textbox", { name: /category/i })).toHaveValue("");
  });

  it("calls listUpcomingEvents when Apply Filters is submitted with all fields empty", async () => {
    const user = userEvent.setup();
    mockListUpcomingEvents
      .mockResolvedValueOnce({ events: [eventA] })
      .mockResolvedValueOnce({ events: [eventA] });

    renderEventsPage();
    await waitForInitialLoad();

    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockListUpcomingEvents).toHaveBeenCalledTimes(2);
    });
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("preserves the chronological order returned by the API", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockResolvedValue({ events: [eventA, eventB] });

    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(
      screen.getByRole("textbox", { name: /category/i }),
      "All"
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await screen.findByText("Summer Music Festival");

    const cards = screen.getAllByRole("article");
    expect(cards[0]).toHaveTextContent("Summer Music Festival");
    expect(cards[1]).toHaveTextContent("Developer Conference");
  });
});

// ===========================================================================
// 3. Date handling
//
// jsdom limitation: native <input type="date"> does not enforce browser-level
// sanitisation in jsdom. Values typed via userEvent are accepted as-is by the
// DOM. The component is responsible for validating the parsed date before
// forwarding it to the API. Tests below verify component-level behaviour only.
// ===========================================================================

describe("EventsPage — date handling", () => {
  beforeEach(() => {
    setAuth(TOKEN_A);
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });
    mockSearchEvents.mockResolvedValue({ events: [eventA] });
  });

  function getSubmittedDate(field: "startDate" | "endDate", callIndex = 0): Date {
    const [, filters] = mockSearchEvents.mock.calls[callIndex]!;
    const iso = filters[field];
    if (!iso) throw new Error(`${field} was not sent`);
    return new Date(iso);
  }

  it("converts a start date to the beginning of that local calendar day", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/start date/i), "2040-06-15");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledTimes(1);
    });

    const sent = getSubmittedDate("startDate");
    expect(isNaN(sent.getTime())).toBe(false);
    expect(sent.getFullYear()).toBe(2040);
    expect(sent.getMonth()).toBe(5); // June = 5
    expect(sent.getDate()).toBe(15);
    expect(sent.getHours()).toBe(0);
    expect(sent.getMinutes()).toBe(0);
    expect(sent.getSeconds()).toBe(0);
    expect(sent.getMilliseconds()).toBe(0);
  });

  it("converts an end date to the end of that local calendar day", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/end date/i), "2040-06-15");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledTimes(1);
    });

    const sent = getSubmittedDate("endDate");
    expect(isNaN(sent.getTime())).toBe(false);
    expect(sent.getFullYear()).toBe(2040);
    expect(sent.getMonth()).toBe(5);
    expect(sent.getDate()).toBe(15);
    expect(sent.getHours()).toBe(23);
    expect(sent.getMinutes()).toBe(59);
    expect(sent.getSeconds()).toBe(59);
    expect(sent.getMilliseconds()).toBe(999);
  });

  it("sends a valid date range with start before end", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/start date/i), "2040-06-01");
    await user.type(screen.getByLabelText(/end date/i), "2040-06-30");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledTimes(1);
    });

    const start = getSubmittedDate("startDate");
    const end = getSubmittedDate("endDate");
    expect(start.getTime()).toBeLessThan(end.getTime());
  });

  it("allows identical start and end dates", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/start date/i), "2040-06-15");
    await user.type(screen.getByLabelText(/end date/i), "2040-06-15");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledTimes(1);
    });

    const [, filters] = mockSearchEvents.mock.calls[0]!;
    expect(filters.startDate).toBeDefined();
    expect(filters.endDate).toBeDefined();
  });

  it("displays a validation error when start date is after end date", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/start date/i), "2040-06-30");
    await user.type(screen.getByLabelText(/end date/i), "2040-06-01");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(
      await screen.findByText(/start date.*after.*end date|end date.*before.*start date|date range/i)
    ).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("omits startDate from the search call when the start date field is cleared", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    // Type a start date then clear it
    await user.type(screen.getByLabelText(/start date/i), "2040-06-15");
    await user.clear(screen.getByLabelText(/start date/i));

    // Type an end date so the form has at least one filter to submit
    await user.type(screen.getByLabelText(/end date/i), "2040-06-30");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledTimes(1);
    });

    const [, filters] = mockSearchEvents.mock.calls[0]!;
    expect(filters.startDate).toBeUndefined();
    expect(filters.endDate).toBeDefined();
  });

  it("omits endDate from the search call when the end date field is cleared", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/start date/i), "2040-06-01");
    await user.type(screen.getByLabelText(/end date/i), "2040-06-30");
    await user.clear(screen.getByLabelText(/end date/i));
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledTimes(1);
    });

    const [, filters] = mockSearchEvents.mock.calls[0]!;
    expect(filters.startDate).toBeDefined();
    expect(filters.endDate).toBeUndefined();
  });
});

// ===========================================================================
// 4. Price validation
//
// Price inputs use type="text" with inputMode="decimal" so that malformed
// values such as "abc", "1e3", or "1.2.3" are not silently sanitised by the
// browser before the component can validate them.
// ===========================================================================

describe("EventsPage — price validation", () => {
  beforeEach(() => {
    setAuth(TOKEN_A);
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });
    mockSearchEvents.mockResolvedValue({ events: [eventA] });
  });

  // --- Valid inputs ---

  it("accepts a valid minimum price", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "100");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        TOKEN_A,
        expect.objectContaining({ minPrice: "100" })
      );
    });
  });

  it("accepts a valid maximum price", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/max(imum)? price/i), "999.99");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        TOKEN_A,
        expect.objectContaining({ maxPrice: "999.99" })
      );
    });
  });

  it("accepts a valid combined price range", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "100");
    await user.type(screen.getByLabelText(/max(imum)? price/i), "500");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      const [, filters] = mockSearchEvents.mock.calls[0]!;
      expect(filters.minPrice).toBe("100");
      expect(filters.maxPrice).toBe("500");
    });
  });

  it("accepts zero as a valid price value", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "0");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      const [, filters] = mockSearchEvents.mock.calls[0]!;
      expect(filters.minPrice).toBe("0");
    });
  });

  it("accepts equal minimum and maximum prices", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "250");
    await user.type(screen.getByLabelText(/max(imum)? price/i), "250");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      const [, filters] = mockSearchEvents.mock.calls[0]!;
      expect(filters.minPrice).toBe("250");
      expect(filters.maxPrice).toBe("250");
    });
  });

  // --- Invalid inputs: non-numeric strings ---

  it("rejects alphabetic price input and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "abc");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("rejects scientific notation price input and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "1e3");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("rejects alphanumeric price input and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "12abc");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("rejects a price with multiple decimal points and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "1.2.3");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  // --- Invalid inputs: out-of-range values ---

  it("rejects a negative minimum price and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "-10");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("rejects a negative maximum price and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/max(imum)? price/i), "-5");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("rejects minimum price greater than maximum price and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "500");
    await user.type(screen.getByLabelText(/max(imum)? price/i), "100");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(
      await screen.findByText(/min(imum)? price.*exceed|greater than.*max/i)
    ).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("rejects a price with more than two decimal places and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "10.999");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("rejects a maximum price with more than two decimal places and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/max(imum)? price/i), "99.999");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("rejects a price exceeding the backend maximum and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    // Backend max is 9999999999.99
    await user.type(
      screen.getByLabelText(/max(imum)? price/i),
      "10000000000"
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("displays an accessible validation message for invalid price input", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(screen.getByLabelText(/min(imum)? price/i), "-5");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 5. Error handling and retry
// ===========================================================================

describe("EventsPage — search error handling and retry", () => {
  beforeEach(() => {
    setAuth(TOKEN_A);
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });
  });

  it("displays an accessible error message when the search API fails", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockRejectedValue(
      new ApiError(500, "Unable to search events")
    );

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/unable to search events/i);
  });

  it("keeps the filter form available after a search error", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockRejectedValue(
      new ApiError(500, "Unable to search events")
    );

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await screen.findByRole("alert");

    expect(
      screen.getByRole("button", { name: /apply filters/i })
    ).toBeInTheDocument();
  });

  it("preserves entered filter values after a search error", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockRejectedValue(
      new ApiError(500, "Unable to search events")
    );

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await screen.findByRole("alert");

    expect(screen.getByRole("textbox", { name: /name/i })).toHaveValue("Music");
  });

  // Retry must repeat the last submitted request, not the current field values.
  // Changing the input after a failed search must not affect what Retry sends.
  it("retries the last submitted search when Retry is clicked after a search error", async () => {
    const user = userEvent.setup();
    mockSearchEvents
      .mockRejectedValueOnce(new ApiError(500, "Unable to search events"))
      .mockResolvedValueOnce({ events: [eventA] });

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await screen.findByRole("alert");

    // Modify the field — retry must ignore this change
    await user.clear(screen.getByRole("textbox", { name: /name/i }));
    await user.type(
      screen.getByRole("textbox", { name: /name/i }),
      "Something Else"
    );

    await user.click(screen.getByRole("button", { name: /retry/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledTimes(2);
      const [, secondFilters] = mockSearchEvents.mock.calls[1]!;
      expect(secondFilters.name).toBe("Music");
    });
  });

  it("displays correct results after a successful retry", async () => {
    const user = userEvent.setup();
    mockSearchEvents
      .mockRejectedValueOnce(new ApiError(500, "Unable to search events"))
      .mockResolvedValueOnce({ events: [eventB] });

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(
      screen.getByRole("textbox", { name: /name/i }),
      "Developer"
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await screen.findByRole("alert");

    await user.click(screen.getByRole("button", { name: /retry/i }));

    expect(
      await screen.findByText("Developer Conference")
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("restores the upcoming events list when Clear Filters is clicked after a search error", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockRejectedValue(
      new ApiError(500, "Unable to search events")
    );
    mockListUpcomingEvents
      .mockResolvedValueOnce({ events: [eventA] })
      .mockResolvedValueOnce({ events: [eventA] });

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await screen.findByRole("alert");

    await user.click(screen.getByRole("button", { name: /clear filters/i }));

    expect(
      await screen.findByText("Summer Music Festival")
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

// ===========================================================================
// 6. Asynchronous race safety
// ===========================================================================

describe("EventsPage — async race safety", () => {
  beforeEach(() => {
    setAuth(TOKEN_A);
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });
  });

  // Scenario A — Overlapping searches
  it("ignores the result of an older search when a newer search completes first", async () => {
    const user = userEvent.setup();
    const searchA = deferred<{ events: Event[] }>();
    const searchB = deferred<{ events: Event[] }>();

    mockSearchEvents
      .mockReturnValueOnce(searchA.promise)
      .mockReturnValueOnce(searchB.promise);

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Alpha");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await user.clear(screen.getByRole("textbox", { name: /name/i }));
    await user.type(screen.getByRole("textbox", { name: /name/i }), "Beta");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    // B resolves first
    await act(async () => {
      searchB.resolve({ events: [eventB] });
    });

    expect(await screen.findByText("Developer Conference")).toBeInTheDocument();

    // A resolves later — must be ignored
    await act(async () => {
      searchA.resolve({ events: [eventC] });
    });

    expect(screen.getByText("Developer Conference")).toBeInTheDocument();
    expect(screen.queryByText("Art Gala")).not.toBeInTheDocument();
  });

  // Scenario B — Clear while searching
  it("discards a pending search result when Clear Filters is clicked before it resolves", async () => {
    const user = userEvent.setup();
    const search = deferred<{ events: Event[] }>();
    const upcoming = deferred<{ events: Event[] }>();

    mockSearchEvents.mockReturnValueOnce(search.promise);
    mockListUpcomingEvents
      .mockResolvedValueOnce({ events: [eventA] })
      .mockReturnValueOnce(upcoming.promise);

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await user.click(screen.getByRole("button", { name: /clear filters/i }));

    await act(async () => {
      upcoming.resolve({ events: [eventA] });
    });

    expect(await screen.findByText("Summer Music Festival")).toBeInTheDocument();

    // Old search resolves — must be ignored
    await act(async () => {
      search.resolve({ events: [eventB] });
    });

    expect(screen.getByText("Summer Music Festival")).toBeInTheDocument();
    expect(screen.queryByText("Developer Conference")).not.toBeInTheDocument();
  });

  // Scenario C — Stale errors
  it("does not replace successful results with a stale error from an older request", async () => {
    const user = userEvent.setup();
    const older = deferred<{ events: Event[] }>();

    mockSearchEvents
      .mockReturnValueOnce(older.promise)
      .mockResolvedValueOnce({ events: [eventB] });

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Alpha");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await user.clear(screen.getByRole("textbox", { name: /name/i }));
    await user.type(screen.getByRole("textbox", { name: /name/i }), "Beta");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByText("Developer Conference")).toBeInTheDocument();

    // Older request rejects — must not replace the successful result
    await act(async () => {
      older.reject(new ApiError(500, "Stale search error"));
    });

    expect(screen.getByText("Developer Conference")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // Scenario D — Authentication changes (initial load)
  it("discards old-session results when the token changes mid-request", async () => {
    const oldSession = deferred<{ events: Event[] }>();
    const newSession = deferred<{ events: Event[] }>();

    mockListUpcomingEvents.mockReturnValueOnce(oldSession.promise);

    setAuth(TOKEN_A);
    const { rerender } = renderEventsPage();

    expect(screen.getByRole("status")).toBeInTheDocument();

    setAuth(TOKEN_B);
    mockListUpcomingEvents.mockReturnValueOnce(newSession.promise);
    rerender(<EventsPage />);

    await act(async () => {
      newSession.resolve({ events: [eventB] });
    });

    expect(await screen.findByText("Developer Conference")).toBeInTheDocument();

    await act(async () => {
      oldSession.resolve({ events: [eventA] });
    });

    expect(screen.getByText("Developer Conference")).toBeInTheDocument();
    expect(screen.queryByText("Summer Music Festival")).not.toBeInTheDocument();
  });

  // Scenario E — Authentication changes during a pending search
  //
  // The new session must not inherit the previous session's submitted search
  // or retry state. Token B's initial load replaces token A's pending search.
  it("clears pending search results and resets search state when the token changes", async () => {
    const user = userEvent.setup();

    const initialLoad = deferred<{ events: Event[] }>();
    const searchTokenA = deferred<{ events: Event[] }>();
    const loadTokenB = deferred<{ events: Event[] }>();

    // TOKEN_A initial load resolves immediately
    mockListUpcomingEvents
      .mockReturnValueOnce(initialLoad.promise)
      .mockReturnValueOnce(loadTokenB.promise);

    setAuth(TOKEN_A);
    const { rerender } = renderEventsPage();

    // Resolve TOKEN_A's initial load so events are visible
    await act(async () => {
      initialLoad.resolve({ events: [eventA] });
    });

    expect(await screen.findByText("Summer Music Festival")).toBeInTheDocument();

    // Submit a search with TOKEN_A — keep it pending
    mockSearchEvents.mockReturnValueOnce(searchTokenA.promise);
    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    // Loading indicator is shown while search is pending
    expect(screen.getByRole("status")).toBeInTheDocument();

    // Token changes to TOKEN_B — component rerenders
    setAuth(TOKEN_B);
    rerender(<EventsPage />);

    // TOKEN_A's results must no longer be visible while TOKEN_B's load is pending
    expect(screen.queryByText("Summer Music Festival")).not.toBeInTheDocument();

    // Resolve TOKEN_B's initial load
    await act(async () => {
      loadTokenB.resolve({ events: [eventB] });
    });

    expect(await screen.findByText("Developer Conference")).toBeInTheDocument();

    // TOKEN_A's old search resolves after TOKEN_B is settled — must be ignored
    await act(async () => {
      searchTokenA.resolve({ events: [eventC] });
    });

    expect(screen.getByText("Developer Conference")).toBeInTheDocument();
    expect(screen.queryByText("Art Gala")).not.toBeInTheDocument();
    // No search state (error or results) from TOKEN_A's session must be visible
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // Scenario F — Unmount safety
  //
  // React Testing Library cannot directly assert that setState was NOT called
  // after unmount. In React 18+, calling setState on an unmounted component is
  // a no-op and does not throw. The absence of an error is the observable
  // guarantee available in this environment.
  it("does not throw when a pending search resolves after the component unmounts", async () => {
    const user = userEvent.setup();
    const search = deferred<{ events: Event[] }>();
    mockSearchEvents.mockReturnValue(search.promise);

    const { unmount } = renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    unmount();

    await act(async () => {
      search.resolve({ events: [eventA] });
    });
  });

  it("does not throw when a pending search rejects after the component unmounts", async () => {
    const user = userEvent.setup();
    const search = deferred<{ events: Event[] }>();
    mockSearchEvents.mockReturnValue(search.promise);

    const { unmount } = renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "Music");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    unmount();

    await act(async () => {
      search.reject(new ApiError(500, "Search failed after unmount"));
    });
  });
});

// ===========================================================================
// 7. Text filter length validation
//
// Backend limits (from searchEventSchema):
//   name     — max 200 characters
//   venue    — max 200 characters
//   category — max 100 characters
//
// The frontend must reject over-length values before sending an API request.
// ===========================================================================

describe("EventsPage — text filter length validation", () => {
  beforeEach(() => {
    setAuth(TOKEN_A);
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA] });
    mockSearchEvents.mockResolvedValue({ events: [eventA] });
  });

  it("accepts a name at the maximum allowed length (200 characters)", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();

    const maxName = "a".repeat(200);
    await user.type(screen.getByRole("textbox", { name: /name/i }), maxName);
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        TOKEN_A,
        expect.objectContaining({ name: maxName })
      );
    });
  });

  it("rejects a name exceeding 200 characters and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();

    await user.type(
      screen.getByRole("textbox", { name: /name/i }),
      "a".repeat(201)
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("accepts a venue at the maximum allowed length (200 characters)", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    const maxVenue = "v".repeat(200);
    await user.type(screen.getByRole("textbox", { name: /venue/i }), maxVenue);
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        TOKEN_A,
        expect.objectContaining({ venue: maxVenue })
      );
    });
  });

  it("rejects a venue exceeding 200 characters and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(
      screen.getByRole("textbox", { name: /venue/i }),
      "v".repeat(201)
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });

  it("accepts a category at the maximum allowed length (100 characters)", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    const maxCategory = "c".repeat(100);
    await user.type(
      screen.getByRole("textbox", { name: /category/i }),
      maxCategory
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await waitFor(() => {
      expect(mockSearchEvents).toHaveBeenCalledWith(
        TOKEN_A,
        expect.objectContaining({ category: maxCategory })
      );
    });
  });

  it("rejects a category exceeding 100 characters and does not call the API", async () => {
    const user = userEvent.setup();
    renderEventsPage();
    await waitForInitialLoad();
    await openAdvancedFilters(user);

    await user.type(
      screen.getByRole("textbox", { name: /category/i }),
      "c".repeat(101)
    );
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(mockSearchEvents).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 8. Results count
// ===========================================================================

describe("EventsPage — results count", () => {
  beforeEach(() => {
    setAuth(TOKEN_A);
    mockListUpcomingEvents.mockResolvedValue({ events: [eventA, eventB] });
  });

  it("displays the number of results returned by a search", async () => {
    const user = userEvent.setup();
    mockSearchEvents.mockResolvedValue({ events: [eventA, eventB, eventC] });

    renderEventsPage();
    await waitForInitialLoad();

    await user.type(screen.getByRole("textbox", { name: /name/i }), "All");
    await user.click(screen.getByRole("button", { name: /apply filters/i }));

    await screen.findByText("Summer Music Festival");

    expect(screen.getByText(/3 (event|result)/i)).toBeInTheDocument();
  });
});
