import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  MemoryRouter,
  Routes,
  Route,
} from "react-router-dom";

import { ProtectedRoute } from "./ProtectedRoute";
import { AdminRoute } from "./AdminRoute";
import { useAuth } from "../auth/useAuth";

import type { AuthContextValue } from "../auth/auth.context";

vi.mock("../auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockUseAuth = vi.mocked(useAuth);

const regularUser = {
  id: "user-1",
  name: "Test User",
  email: "user@example.com",
  role: "USER" as const,
};

const adminUser = {
  ...regularUser,
  role: "ADMIN" as const,
};

function setAuth(
  overrides: Partial<AuthContextValue> = {}
) {
  mockUseAuth.mockReturnValue({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    login: vi.fn(),
    logout: vi.fn(),
    ...overrides,
  });
}

function renderRoutes(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/login"
          element={<h1>Login page</h1>}
        />

        <Route
          element={<ProtectedRoute />}
        >
          <Route
            path="/"
            element={<h1>Event dashboard</h1>}
          />

          <Route
            path="/bookings"
            element={<h1>My Bookings</h1>}
          />
        </Route>

        <Route element={<AdminRoute />}>
          <Route
            path="/admin"
            element={<h1>Admin dashboard</h1>}
          />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe("ProtectedRoute", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setAuth();
  });

  it("redirects unauthenticated users to login", () => {
    renderRoutes("/bookings");

    expect(
      screen.getByRole("heading", {
        name: "Login page",
      })
    ).toBeInTheDocument();

    expect(
      screen.queryByText("My Bookings")
    ).not.toBeInTheDocument();
  });

  it("allows authenticated users to access protected pages", () => {
    setAuth({
      user: regularUser,
      token: "valid-token",
      isAuthenticated: true,
    });

    renderRoutes("/bookings");

    expect(
      screen.getByRole("heading", {
        name: "My Bookings",
      })
    ).toBeInTheDocument();
  });

  it("shows a loading state while restoring authentication", () => {
    setAuth({ isLoading: true });

    renderRoutes("/bookings");

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Loading");

    expect(
      screen.queryByText("Login page")
    ).not.toBeInTheDocument();

    expect(
      screen.queryByText("My Bookings")
    ).not.toBeInTheDocument();
  });
});

describe("AdminRoute", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setAuth();
  });

  it("redirects unauthenticated users to login", () => {
    renderRoutes("/admin");

    expect(
      screen.getByText("Login page")
    ).toBeInTheDocument();

    expect(
      screen.queryByText("Admin dashboard")
    ).not.toBeInTheDocument();
  });

  it("redirects regular users to the event dashboard", () => {
    setAuth({
      user: regularUser,
      token: "valid-token",
      isAuthenticated: true,
    });

    renderRoutes("/admin");

    expect(
      screen.getByText("Event dashboard")
    ).toBeInTheDocument();

    expect(
      screen.queryByText("Admin dashboard")
    ).not.toBeInTheDocument();
  });

  it("allows administrators to access admin pages", () => {
    setAuth({
      user: adminUser,
      token: "admin-token",
      isAuthenticated: true,
    });

    renderRoutes("/admin");

    expect(
      screen.getByText("Admin dashboard")
    ).toBeInTheDocument();
  });

  it("waits for authentication before checking the role", () => {
    setAuth({ isLoading: true });

    renderRoutes("/admin");

    expect(
      screen.getByRole("status")
    ).toHaveTextContent("Loading");

    expect(
      screen.queryByText("Admin dashboard")
    ).not.toBeInTheDocument();

    expect(
      screen.queryByText("Login page")
    ).not.toBeInTheDocument();
  });
});
