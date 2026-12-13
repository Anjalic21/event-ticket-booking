import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import App from "./App";
import { AUTH_TOKEN_KEY } from "./auth/auth.context";
import { apiRequest, setUnauthorizedHandler } from "./api/client";

const regularUser = {
  id: "user-1",
  name: "Alice Johnson",
  email: "alice@example.com",
  role: "USER" as const,
};

const adminUser = {
  id: "admin-1",
  name: "Bob Admin",
  email: "admin@example.com",
  role: "ADMIN" as const,
};

function renderAppAt(path: string) {
  window.history.replaceState({}, "", path);
  return render(<App />);
}

describe("App routing and authentication integration", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    sessionStorage.clear();
    setUnauthorizedHandler(null);
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:3000/api");
    window.history.replaceState({}, "", "/");
  });

  afterEach(() => {
    setUnauthorizedHandler(null);
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("displays application branding and redirects unauthenticated users from protected routes to login", () => {
    renderAppAt("/bookings");

    expect(screen.getByText("Eventora")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /welcome back/i })
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
  });

  it("redirects unauthenticated users from admin routes to login", () => {
    renderAppAt("/admin/events/new");

    expect(
      screen.getByRole("heading", { name: /welcome back/i })
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
  });

  it("allows unauthenticated users to visit the registration page and navigate to login", async () => {
    const user = userEvent.setup();
    renderAppAt("/register");

    expect(
      screen.getByRole("heading", { name: /your next adventure starts here\./i })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /sign in/i }));

    expect(
      screen.getByRole("heading", { name: /welcome back/i })
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe("/login");
  });

  it("authenticates through the real AuthProvider on login and redirects to the event dashboard", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValueOnce(
      Response.json({
        message: "Login successful",
        token: "live-jwt-token",
        user: regularUser,
      })
    );

    renderAppAt("/login");

    await user.type(
      screen.getByLabelText(/email address/i),
      "alice@example.com"
    );
    await user.type(screen.getByLabelText(/^password$/i), "Password123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /upcoming events/i })
      ).toBeInTheDocument();
    });

    expect(window.location.pathname).toBe("/");
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("live-jwt-token");
    expect(screen.getByText("Alice Johnson")).toBeInTheDocument();
  });

  it("shows loading state during session restoration without prematurely exposing protected content", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "saved-token");

    let resolveProfile: ((response: Response) => void) | undefined;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolveProfile = resolve;
        })
    );

    renderAppAt("/bookings");

    expect(screen.getByRole("status")).toHaveTextContent(/loading/i);
    expect(
      screen.queryByRole("heading", { name: /my bookings/i })
    ).not.toBeInTheDocument();

    resolveProfile?.(Response.json({ user: regularUser }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /my bookings/i })
      ).toBeInTheDocument();
    });
  });

  it("blocks regular users from administrator routes and redirects them to the event dashboard", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "user-token");
    fetchMock.mockResolvedValueOnce(Response.json({ user: regularUser }));

    renderAppAt("/admin");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /upcoming events/i })
      ).toBeInTheDocument();
    });

    expect(window.location.pathname).toBe("/");
    expect(
      screen.queryByRole("link", { name: /^admin$/i })
    ).not.toBeInTheDocument();
  });

  it("allows administrators to access all administrator routes", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "admin-token");
    fetchMock.mockResolvedValueOnce(Response.json({ user: adminUser }));

    fetchMock.mockResolvedValueOnce(
      Response.json({ events: [] })
    );

    const { unmount } = renderAppAt("/admin");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /manage events/i })
      ).toBeInTheDocument();
    });
    expect(
      screen.getByRole("link", { name: /^admin$/i })
    ).toBeInTheDocument();

    unmount();

    fetchMock.mockResolvedValueOnce(Response.json({ user: adminUser }));
    const secondMount = renderAppAt("/admin/events/new");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /create event/i })
      ).toBeInTheDocument();
    });

    secondMount.unmount();

    fetchMock.mockResolvedValueOnce(Response.json({ user: adminUser }));
    renderAppAt("/admin/events/evt-123/edit");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /edit event/i })
      ).toBeInTheDocument();
    });
  });

  it("redirects already authenticated users away from login and register pages", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "user-token");
    fetchMock.mockResolvedValueOnce(Response.json({ user: regularUser }));

    const { unmount } = renderAppAt("/login");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /upcoming events/i })
      ).toBeInTheDocument();
    });
    expect(window.location.pathname).toBe("/");

    unmount();

    fetchMock.mockResolvedValueOnce(Response.json({ user: regularUser }));
    renderAppAt("/register");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /upcoming events/i })
      ).toBeInTheDocument();
    });
    expect(window.location.pathname).toBe("/");
  });

  it("clears the session and redirects to login when logging out", async () => {
    const user = userEvent.setup();
    sessionStorage.setItem(AUTH_TOKEN_KEY, "user-token");
    fetchMock.mockResolvedValueOnce(Response.json({ user: regularUser }));

    renderAppAt("/");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /upcoming events/i })
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /log out/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /welcome back/i })
      ).toBeInTheDocument();
    });

    expect(window.location.pathname).toBe("/login");
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
  });

  it("renders a useful 404 page for unknown routes", () => {
    renderAppAt("/non-existent-route");

    expect(screen.getByText("404")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /page not found/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /back to/i })
    ).toBeInTheDocument();
  });

  it("invalidates the session, clears storage, and redirects to login with a session-expired notice on authenticated HTTP 401", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "active-token");
    fetchMock.mockResolvedValueOnce(Response.json({ user: regularUser }));

    renderAppAt("/bookings");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /my bookings/i })
      ).toBeInTheDocument();
    });

    fetchMock.mockResolvedValueOnce(
      Response.json(
        { message: "Invalid or expired token" },
        { status: 401 }
      )
    );

    await expect(
      apiRequest("/bookings/me", { token: "active-token" })
    ).rejects.toMatchObject({ status: 401 });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /welcome back/i })
      ).toBeInTheDocument();
    });

    expect(window.location.pathname).toBe("/login");
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent(
      /session has expired/i
    );
  });

  it("keeps failed login HTTP 401 as a normal login error without showing a session-expired message", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValueOnce(
      Response.json(
        { message: "Invalid email or password" },
        { status: 401 }
      )
    );

    renderAppAt("/login");

    await user.type(
      screen.getByLabelText(/email address/i),
      "alice@example.com"
    );
    await user.type(screen.getByLabelText(/^password$/i), "WrongPass");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Invalid email or password");
    expect(alert).not.toHaveTextContent(/session has expired/i);
    expect(window.location.pathname).toBe("/login");
  });

  it("does not log users out on HTTP 403, HTTP 5xx, or network errors", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "active-token");
    fetchMock.mockResolvedValueOnce(Response.json({ user: regularUser }));

    renderAppAt("/");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /upcoming events/i })
      ).toBeInTheDocument();
    });

    fetchMock.mockResolvedValueOnce(
      Response.json({ message: "Admin access required" }, { status: 403 })
    );
    await expect(
      apiRequest("/events", { method: "POST", body: {}, token: "active-token" })
    ).rejects.toMatchObject({ status: 403 });

    fetchMock.mockResolvedValueOnce(
      Response.json({ message: "Server error" }, { status: 500 })
    );
    await expect(
      apiRequest("/events", { token: "active-token" })
    ).rejects.toMatchObject({ status: 500 });

    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(
      apiRequest("/events", { token: "active-token" })
    ).rejects.toMatchObject({ status: 0 });

    expect(
      screen.getByRole("heading", { name: /upcoming events/i })
    ).toBeInTheDocument();
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("active-token");
  });

  it("ignores delayed HTTP 401 responses for an older token after signing in with a new session", async () => {
    const user = userEvent.setup();
    fetchMock.mockResolvedValueOnce(
      Response.json({
        message: "Login successful",
        token: "new-session-token",
        user: regularUser,
      })
    );

    renderAppAt("/login");

    await user.type(
      screen.getByLabelText(/email address/i),
      "alice@example.com"
    );
    await user.type(screen.getByLabelText(/^password$/i), "Password123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /upcoming events/i })
      ).toBeInTheDocument();
    });

    fetchMock.mockResolvedValueOnce(
      Response.json(
        { message: "Invalid or expired token" },
        { status: 401 }
      )
    );

    await expect(
      apiRequest("/events", { token: "old-session-token" })
    ).rejects.toMatchObject({ status: 401 });

    expect(
      screen.getByRole("heading", { name: /upcoming events/i })
    ).toBeInTheDocument();
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe(
      "new-session-token"
    );
  });

  it("handles multiple concurrent HTTP 401 responses cleanly without redirect loops", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "active-token");
    fetchMock.mockResolvedValueOnce(Response.json({ user: regularUser }));

    renderAppAt("/");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /upcoming events/i })
      ).toBeInTheDocument();
    });

    fetchMock
      .mockResolvedValueOnce(
        Response.json({ message: "Invalid or expired token" }, { status: 401 })
      )
      .mockResolvedValueOnce(
        Response.json({ message: "Invalid or expired token" }, { status: 401 })
      )
      .mockResolvedValueOnce(
        Response.json({ message: "Invalid or expired token" }, { status: 401 })
      );

    await Promise.allSettled([
      apiRequest("/events", { token: "active-token" }),
      apiRequest("/bookings/me", { token: "active-token" }),
      apiRequest("/auth/me", { token: "active-token" }),
    ]);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /welcome back/i })
      ).toBeInTheDocument();
    });

    expect(window.location.pathname).toBe("/login");
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByRole("alert")).toHaveTextContent(
      /session has expired/i
    );
  });

  it("provides retry and sign-in-again recovery when session restoration fails with a transient error", async () => {
    const user = userEvent.setup();
    sessionStorage.setItem(AUTH_TOKEN_KEY, "saved-token");
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    renderAppAt("/bookings");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/unable to connect to the server/i);
    expect(
      screen.queryByRole("heading", { name: /my bookings/i })
    ).not.toBeInTheDocument();
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("saved-token");

    fetchMock.mockResolvedValueOnce(Response.json({ user: regularUser }));
    await user.click(screen.getByRole("button", { name: /retry/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /my bookings/i })
      ).toBeInTheDocument();
    });
  });

  it("allows signing in again when session restoration fails with a transient error", async () => {
    const user = userEvent.setup();
    sessionStorage.setItem(AUTH_TOKEN_KEY, "saved-token");
    fetchMock.mockResolvedValueOnce(
      Response.json({ message: "Service unavailable" }, { status: 503 })
    );

    renderAppAt("/bookings");

    await screen.findByRole("alert");

    await user.click(screen.getByRole("button", { name: /sign in again/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /welcome back/i })
      ).toBeInTheDocument();
    });

    expect(window.location.pathname).toBe("/login");
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
  });

  it("ignores a genuinely delayed HTTP 401 from an older session after logout and re-login even with an identical token", async () => {
    const user = userEvent.setup();
    sessionStorage.setItem(AUTH_TOKEN_KEY, "reusable-token");
    // 1. Session profile restore
    fetchMock.mockResolvedValueOnce(Response.json({ user: regularUser }));
    // 2. EventsPage initial fetch
    fetchMock.mockResolvedValueOnce(Response.json({ events: [] }));

    renderAppAt("/");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /upcoming events/i })
      ).toBeInTheDocument();
    });

    let resolveDelayed401: ((response: Response) => void) | undefined;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolveDelayed401 = resolve;
        })
    );

    const delayedRequest = apiRequest("/events", {
      token: "reusable-token",
    });

    await user.click(screen.getByRole("button", { name: /log out/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /welcome back/i })
      ).toBeInTheDocument();
    });

    // 3. Login response
    fetchMock.mockResolvedValueOnce(
      Response.json({
        message: "Login successful",
        token: "reusable-token",
        user: regularUser,
      })
    );
    // 4. EventsPage fetch after re-login
    fetchMock.mockResolvedValueOnce(Response.json({ events: [] }));

    await user.type(
      screen.getByLabelText(/email address/i),
      "alice@example.com"
    );
    await user.type(screen.getByLabelText(/^password$/i), "Password123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /upcoming events/i })
      ).toBeInTheDocument();
    });

    resolveDelayed401?.(
      Response.json(
        { message: "Invalid or expired token" },
        { status: 401 }
      )
    );

    await expect(delayedRequest).rejects.toMatchObject({ status: 401 });

    expect(
      screen.getByRole("heading", { name: /upcoming events/i })
    ).toBeInTheDocument();
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("reusable-token");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("preserves the saved token and renders recoverable access-denied UI when session restoration returns HTTP 403", async () => {
    const user = userEvent.setup();
    sessionStorage.setItem(AUTH_TOKEN_KEY, "saved-token");
    fetchMock.mockResolvedValueOnce(
      Response.json({ message: "Access denied" }, { status: 403 })
    );

    renderAppAt("/bookings");

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Access denied");
    expect(
      screen.queryByRole("heading", { name: /my bookings/i })
    ).not.toBeInTheDocument();
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("saved-token");

    fetchMock.mockResolvedValueOnce(Response.json({ user: regularUser }));
    await user.click(screen.getByRole("button", { name: /retry/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /my bookings/i })
      ).toBeInTheDocument();
    });
  });

  it("renders consistent session recovery on admin, login, and register routes on HTTP 403 restoration failure", async () => {
    const user = userEvent.setup();
    sessionStorage.setItem(AUTH_TOKEN_KEY, "saved-token");
    fetchMock.mockResolvedValueOnce(
      Response.json({ message: "Access denied" }, { status: 403 })
    );

    const firstMount = renderAppAt("/admin");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Access denied"
    );
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("saved-token");
    firstMount.unmount();

    fetchMock.mockResolvedValueOnce(
      Response.json({ message: "Access denied" }, { status: 403 })
    );
    const secondMount = renderAppAt("/login");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Access denied"
    );
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("saved-token");
    secondMount.unmount();

    fetchMock.mockResolvedValueOnce(
      Response.json({ message: "Access denied" }, { status: 403 })
    );
    renderAppAt("/register");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Access denied"
    );
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("saved-token");

    await user.click(
      screen.getByRole("button", { name: /sign in again/i })
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /welcome back/i })
      ).toBeInTheDocument();
    });
    expect(window.location.pathname).toBe("/login");
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
  });
});
