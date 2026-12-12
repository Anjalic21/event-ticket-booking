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
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:3000/api");
    window.history.replaceState({}, "", "/");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("displays application branding and redirects unauthenticated users from protected routes to login", () => {
    renderAppAt("/bookings");

    expect(screen.getByText("Event Ticket Booking")).toBeInTheDocument();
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
      screen.getByRole("heading", { name: /create your account/i })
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
});
