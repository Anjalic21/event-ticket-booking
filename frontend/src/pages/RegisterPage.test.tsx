import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { RegisterPage } from "./RegisterPage";
import * as authApi from "../auth/auth.api";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import type { AuthContextValue } from "../auth/auth.context";
import type { RegisterResponse } from "../types/auth";

vi.mock("../auth/auth.api", () => ({
  register: vi.fn(),
  login: vi.fn(),
  getProfile: vi.fn(),
}));

vi.mock("../auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockRegister = vi.mocked(authApi.register);
const mockUseAuth = vi.mocked(useAuth);

function setAuth(overrides: Partial<AuthContextValue> = {}) {
  mockUseAuth.mockReturnValue({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: false,
    sessionError: null,
    sessionExpiredMessage: null,
    login: vi.fn().mockResolvedValue(true),
    logout: vi.fn(),
    retrySession: vi.fn(),
    ...overrides,
  });
}

function LoginRouteProbe() {
  const location = useLocation();
  const state = location.state as
    | { registrationSuccess?: string }
    | null;

  return (
    <div>
      <h1>Login page</h1>
      {state?.registrationSuccess && (
        <p role="status">{state.registrationSuccess}</p>
      )}
    </div>
  );
}

function renderRegisterPage() {
  return render(
    <MemoryRouter initialEntries={["/register"]}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginRouteProbe />} />
        <Route path="/" element={<h1>Event dashboard</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("RegisterPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setAuth();
  });

  it("renders accessible registration fields, login link, and no role selection", () => {
    renderRegisterPage();

    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toHaveAttribute(
      "type",
      "password"
    );
    expect(screen.getByLabelText(/confirm password/i)).toHaveAttribute(
      "type",
      "password"
    );

    expect(
      screen.getByRole("button", { name: /create account/i })
    ).toBeInTheDocument();

    const loginLink = screen.getByRole("link", { name: /sign in/i });
    expect(loginLink).toHaveAttribute("href", "/login");

    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/admin/i)).not.toBeInTheDocument();
  });

  it("toggles visibility for password and confirm password inputs", async () => {
    const user = userEvent.setup();
    renderRegisterPage();

    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmInput = screen.getByLabelText(/confirm password/i);

    await user.click(
      screen.getByRole("button", { name: /^show password$/i })
    );
    expect(passwordInput).toHaveAttribute("type", "text");
    expect(confirmInput).toHaveAttribute("type", "password");

    await user.click(
      screen.getByRole("button", { name: /show confirm password/i })
    );
    expect(confirmInput).toHaveAttribute("type", "text");

    await user.click(
      screen.getByRole("button", { name: /^hide password$/i })
    );
    expect(passwordInput).toHaveAttribute("type", "password");
  });

  it("validates required fields and backend registration rules", async () => {
    const user = userEvent.setup();
    renderRegisterPage();

    await user.click(
      screen.getByRole("button", { name: /create account/i })
    );

    expect(mockRegister).not.toHaveBeenCalled();
    expect(
      screen.getByText(/full name is required/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/email address is required/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    expect(
      screen.getByText(/please confirm your password/i)
    ).toBeInTheDocument();
  });

  it("validates name length, email format, password strength, and password match", async () => {
    const user = userEvent.setup();
    renderRegisterPage();

    await user.type(
      screen.getByLabelText(/full name/i),
      "A".repeat(101)
    );
    await user.type(
      screen.getByLabelText(/email address/i),
      "bad-email"
    );
    await user.type(screen.getByLabelText(/^password$/i), "short");
    await user.type(
      screen.getByLabelText(/confirm password/i),
      "different"
    );

    await user.click(
      screen.getByRole("button", { name: /create account/i })
    );

    expect(mockRegister).not.toHaveBeenCalled();
    expect(
      screen.getByText(/full name must not exceed 100 characters/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/please enter a valid email address/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/password must be at least 8 characters/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/passwords do not match/i)
    ).toBeInTheDocument();
  });

  it("validates maximum password byte length consistent with the backend", async () => {
    const user = userEvent.setup();
    renderRegisterPage();

    await user.type(screen.getByLabelText(/full name/i), "Test User");
    await user.type(
      screen.getByLabelText(/email address/i),
      "test@example.com"
    );
    const overLimitPassword = "a".repeat(73);
    await user.type(
      screen.getByLabelText(/^password$/i),
      overLimitPassword
    );
    await user.type(
      screen.getByLabelText(/confirm password/i),
      overLimitPassword
    );

    await user.click(
      screen.getByRole("button", { name: /create account/i })
    );

    expect(mockRegister).not.toHaveBeenCalled();
    expect(
      screen.getByText(/password must not exceed 72 bytes/i)
    ).toBeInTheDocument();
  });

  it("shows loading state, calls register without role, and redirects to login on success", async () => {
    const user = userEvent.setup();
    let resolveRegister:
      | ((value: RegisterResponse) => void)
      | undefined;

    mockRegister.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveRegister = resolve;
        })
    );

    renderRegisterPage();

    await user.type(
      screen.getByLabelText(/full name/i),
      "  Jane Doe  "
    );
    await user.type(
      screen.getByLabelText(/email address/i),
      "  jane@example.com  "
    );
    await user.type(
      screen.getByLabelText(/^password$/i),
      "StrongPass123!"
    );
    await user.type(
      screen.getByLabelText(/confirm password/i),
      "StrongPass123!"
    );

    await user.click(
      screen.getByRole("button", { name: /create account/i })
    );

    const pendingButton = screen.getByRole("button", {
      name: /creating account/i,
    });
    expect(pendingButton).toBeDisabled();

    await user.click(pendingButton);
    expect(mockRegister).toHaveBeenCalledTimes(1);
    expect(mockRegister).toHaveBeenCalledWith({
      name: "Jane Doe",
      email: "jane@example.com",
      password: "StrongPass123!",
    });

    resolveRegister?.({
      message: "User registered successfully",
      user: {
        id: "user-1",
        name: "Jane Doe",
        email: "jane@example.com",
        role: "USER",
      },
    });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Login page" })
      ).toBeInTheDocument();
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      /account created successfully/i
    );
  });

  it("displays duplicate email errors from the backend", async () => {
    const user = userEvent.setup();
    mockRegister.mockRejectedValue(
      new ApiError(409, "Email already registered")
    );

    renderRegisterPage();

    await user.type(screen.getByLabelText(/full name/i), "Jane Doe");
    await user.type(
      screen.getByLabelText(/email address/i),
      "jane@example.com"
    );
    await user.type(
      screen.getByLabelText(/^password$/i),
      "StrongPass123!"
    );
    await user.type(
      screen.getByLabelText(/confirm password/i),
      "StrongPass123!"
    );

    await user.click(
      screen.getByRole("button", { name: /create account/i })
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Email already registered");
    expect(
      screen.getByRole("button", { name: /create account/i })
    ).toBeEnabled();
  });

  it("redirects already authenticated users to the event dashboard", () => {
    setAuth({
      user: {
        id: "user-1",
        name: "Test User",
        email: "user@example.com",
        role: "USER",
      },
      token: "valid-token",
      isAuthenticated: true,
    });

    renderRegisterPage();

    expect(
      screen.getByRole("heading", { name: "Event dashboard" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /create account/i })
    ).not.toBeInTheDocument();
  });

  it("displays a session-restoration loading state without showing the registration form", () => {
    setAuth({ isLoading: true, isAuthenticated: false });

    renderRegisterPage();

    expect(screen.getByRole("status")).toHaveTextContent(
      /checking session/i
    );
    expect(
      screen.queryByLabelText(/full name/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/email address/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /create account/i })
    ).not.toBeInTheDocument();
  });

  it("renders session recovery controls on RegisterPage when sessionError is set", async () => {
    const user = userEvent.setup();
    const retrySessionMock = vi.fn().mockResolvedValue(undefined);
    const logoutMock = vi.fn();

    setAuth({
      isAuthenticated: false,
      isLoading: false,
      sessionError: "Access denied",
      retrySession: retrySessionMock,
      logout: logoutMock,
    });

    renderRegisterPage();

    expect(screen.getByRole("alert")).toHaveTextContent("Access denied");
    expect(
      screen.queryByRole("button", { name: /create account/i })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /retry/i }));
    expect(retrySessionMock).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole("button", { name: /sign in again/i })
    );
    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("heading", { name: "Login page" })
    ).toBeInTheDocument();
  });

  it("renders Eventora registration heading, supporting copy, and accessible password requirements", () => {
    renderRegisterPage();

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /^your next adventure starts here\.$/i,
      })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /create your eventora account and discover experiences worth remembering\./i
      )
    ).toBeInTheDocument();

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAccessibleDescription(
      /minimum 8 characters.*72/i
    );
    expect(screen.getByText(/great moments start here\./i)).toBeInTheDocument();
  });
});
