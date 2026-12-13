import { StrictMode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { LoginPage } from "./LoginPage";
import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import type { AuthContextValue } from "../auth/auth.context";

vi.mock("../auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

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

function renderLoginPage(
  initialEntry: string | { pathname: string; state?: unknown } = "/login"
) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<h1>Register page</h1>} />
        <Route path="/" element={<h1>Event dashboard</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe("LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setAuth();
  });

  it("renders accessible email, password, submit button, and registration link", () => {
    renderLoginPage();

    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText(/^password$/i);

    expect(emailInput).toBeInTheDocument();
    expect(emailInput).toHaveAttribute("type", "email");
    expect(passwordInput).toBeInTheDocument();
    expect(passwordInput).toHaveAttribute("type", "password");

    expect(
      screen.getByRole("button", { name: /sign in/i })
    ).toBeInTheDocument();

    const registerLink = screen.getByRole("link", {
      name: /create an account/i,
    });
    expect(registerLink).toHaveAttribute("href", "/register");
  });

  it("toggles password visibility when the show/hide password button is clicked", async () => {
    const user = userEvent.setup();
    renderLoginPage();

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute("type", "password");

    const toggleButton = screen.getByRole("button", {
      name: /show password/i,
    });
    await user.click(toggleButton);

    expect(passwordInput).toHaveAttribute("type", "text");
    expect(
      screen.getByRole("button", { name: /hide password/i })
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /hide password/i })
    );
    expect(passwordInput).toHaveAttribute("type", "password");
  });

  it("validates required fields and email format before submitting", async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn();
    setAuth({ login: loginMock });

    renderLoginPage();

    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(loginMock).not.toHaveBeenCalled();
    expect(
      screen.getByText(/email address is required/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();

    await user.type(
      screen.getByLabelText(/email address/i),
      "invalid-email"
    );
    await user.type(screen.getByLabelText(/^password$/i), "Password123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(loginMock).not.toHaveBeenCalled();
    expect(
      screen.getByText(/please enter a valid email address/i)
    ).toBeInTheDocument();
  });

  it("validates maximum password length consistent with the backend", async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn();
    setAuth({ login: loginMock });

    renderLoginPage();

    await user.type(
      screen.getByLabelText(/email address/i),
      "user@example.com"
    );
    await user.type(
      screen.getByLabelText(/^password$/i),
      "a".repeat(73)
    );
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(loginMock).not.toHaveBeenCalled();
    expect(
      screen.getByText(/password must not exceed 72 bytes/i)
    ).toBeInTheDocument();
  });

  it("disables submission and shows a loading state while login is pending", async () => {
    const user = userEvent.setup();
    let resolveLogin: ((authenticated: boolean) => void) | undefined;

    const loginMock = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          resolveLogin = resolve;
        })
    );
    setAuth({ login: loginMock });

    renderLoginPage();

    await user.type(
      screen.getByLabelText(/email address/i),
      "user@example.com"
    );
    await user.type(
      screen.getByLabelText(/^password$/i),
      "Password123!"
    );

    const submitButton = screen.getByRole("button", { name: /sign in/i });
    await user.click(submitButton);

    const pendingButton = screen.getByRole("button", {
      name: /signing in/i,
    });
    expect(pendingButton).toBeDisabled();

    await user.click(pendingButton);
    expect(loginMock).toHaveBeenCalledTimes(1);

    resolveLogin?.(true);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Event dashboard" })
      ).toBeInTheDocument();
    });
  });

  it("submits credentials and redirects to the event dashboard on success", async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockResolvedValue(true);
    setAuth({ login: loginMock });

    renderLoginPage();

    await user.type(
      screen.getByLabelText(/email address/i),
      "  user@example.com  "
    );
    await user.type(
      screen.getByLabelText(/^password$/i),
      "Password123!"
    );
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: "user@example.com",
        password: "Password123!",
      });
    });

    expect(
      screen.getByRole("heading", { name: "Event dashboard" })
    ).toBeInTheDocument();
  });

  it("displays backend error messages when login fails", async () => {
    const user = userEvent.setup();
    const loginMock = vi
      .fn()
      .mockRejectedValue(new ApiError(401, "Invalid email or password"));
    setAuth({ login: loginMock });

    renderLoginPage();

    await user.type(
      screen.getByLabelText(/email address/i),
      "user@example.com"
    );
    await user.type(
      screen.getByLabelText(/^password$/i),
      "WrongPassword"
    );
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Invalid email or password");
    expect(
      screen.getByRole("button", { name: /sign in/i })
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

    renderLoginPage();

    expect(
      screen.getByRole("heading", { name: "Event dashboard" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /sign in/i })
    ).not.toBeInTheDocument();
  });

  it("displays a registration success banner when redirected from registration", () => {
    renderLoginPage({
      pathname: "/login",
      state: {
        registrationSuccess:
          "Account created successfully. Please sign in.",
      },
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Account created successfully. Please sign in."
    );
  });

  it("displays a session-restoration loading state without showing the login form", () => {
    setAuth({ isLoading: true, isAuthenticated: false });

    renderLoginPage();

    expect(screen.getByRole("status")).toHaveTextContent(
      /checking session/i
    );
    expect(
      screen.queryByLabelText(/email address/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText(/^password$/i)
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /sign in/i })
    ).not.toBeInTheDocument();
  });

  it("allows resubmitting the login form after a failed attempt", async () => {
    const user = userEvent.setup();
    const loginMock = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(401, "Invalid email or password"))
      .mockResolvedValueOnce(true);
    setAuth({ login: loginMock });

    renderLoginPage();

    await user.type(
      screen.getByLabelText(/email address/i),
      "user@example.com"
    );
    await user.type(
      screen.getByLabelText(/^password$/i),
      "WrongPassword"
    );
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Invalid email or password"
    );

    const passwordInput = screen.getByLabelText(/^password$/i);
    await user.clear(passwordInput);
    await user.type(passwordInput, "CorrectPassword123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledTimes(2);
    });

    expect(
      screen.getByRole("heading", { name: "Event dashboard" })
    ).toBeInTheDocument();
  });

  it("does not navigate to the dashboard when a superseded login resolves without authenticating", async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockResolvedValue(false);
    setAuth({ login: loginMock, isAuthenticated: false });

    renderLoginPage();

    await user.type(
      screen.getByLabelText(/email address/i),
      "user@example.com"
    );
    await user.type(
      screen.getByLabelText(/^password$/i),
      "Password123!"
    );
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledTimes(1);
    });

    expect(
      screen.queryByRole("heading", { name: "Event dashboard" })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /sign in/i })
    ).toBeEnabled();
  });

  it("completes login navigation normally under React StrictMode", async () => {
    const user = userEvent.setup();
    const loginMock = vi.fn().mockResolvedValue(true);
    setAuth({ login: loginMock });

    render(
      <StrictMode>
        <MemoryRouter initialEntries={["/login"]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<h1>Event dashboard</h1>} />
          </Routes>
        </MemoryRouter>
      </StrictMode>
    );

    await user.type(
      screen.getByLabelText(/email address/i),
      "user@example.com"
    );
    await user.type(
      screen.getByLabelText(/^password$/i),
      "Password123!"
    );
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Event dashboard" })
      ).toBeInTheDocument();
    });
  });

  it("renders session recovery controls on LoginPage when sessionError is set", async () => {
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

    renderLoginPage();

    expect(screen.getByRole("alert")).toHaveTextContent("Access denied");
    expect(
      screen.queryByRole("button", { name: /sign in$/i })
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /retry/i }));
    expect(retrySessionMock).toHaveBeenCalledTimes(1);

    await user.click(
      screen.getByRole("button", { name: /sign in again/i })
    );
    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it("renders Eventora welcome heading, supporting copy, and showcase panel", () => {
    renderLoginPage();

    expect(
      screen.getByRole("heading", { level: 1, name: /^welcome back\.$/i })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /your next experience awaits\. sign in to discover and book unforgettable events\./i
      )
    ).toBeInTheDocument();
    expect(screen.getByText(/great moments start here\./i)).toBeInTheDocument();
  });
});
