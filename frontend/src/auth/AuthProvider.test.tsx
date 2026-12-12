import { StrictMode, type ReactNode } from "react";
import {
  act,
  renderHook,
  waitFor,
} from "@testing-library/react";

import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import { AuthProvider } from "./AuthProvider";
import { useAuth } from "./useAuth";
import { AUTH_TOKEN_KEY } from "./auth.context";
import * as authApi from "./auth.api";
import { ApiError, apiRequest, setUnauthorizedHandler } from "../api/client";

import type { LoginResponse, ProfileResponse, User } from "../types/auth";

vi.mock("./auth.api");

const user: User = {
  id: "user-1",
  name: "Test User",
  email: "user@example.com",
  role: "USER",
};

const credentials = {
  email: "user@example.com",
  password: "TestPassword123",
};

describe("AuthProvider", () => {
  beforeEach(() => {
    sessionStorage.clear();
    setUnauthorizedHandler(null);
    vi.resetAllMocks();
  });

  it("starts with an unauthenticated user", () => {
    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider }
    );

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isLoading).toBe(false);
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
  });

  it("authenticates a user after successful login", async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      message: "Login successful",
      token: "valid-token",
      user,
    });

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider }
    );

    await act(async () => {
      await result.current.login(credentials);
    });

    expect(authApi.login).toHaveBeenCalledWith(
      credentials
    );

    expect(result.current.user).toEqual(user);
    expect(result.current.token).toBe("valid-token");
    expect(result.current.isAuthenticated).toBe(true);
  });

  it("stores the token after successful login", async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      message: "Login successful",
      token: "valid-token",
      user,
    });

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider }
    );

    await act(async () => {
      await result.current.login(credentials);
    });

    expect(
      sessionStorage.getItem(AUTH_TOKEN_KEY)
    ).toBe("valid-token");
  });

  it("does not authenticate a user after failed login", async () => {
    vi.mocked(authApi.login).mockRejectedValue(
      new Error("Invalid email or password")
    );

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider }
    );

    await act(async () => {
      await expect(
        result.current.login(credentials)
      ).rejects.toThrow("Invalid email or password");
    });

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);

    expect(
      sessionStorage.getItem(AUTH_TOKEN_KEY)
    ).toBeNull();
  });

  it("clears authentication state on logout", async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      message: "Login successful",
      token: "valid-token",
      user,
    });

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider }
    );

    await act(async () => {
      await result.current.login(credentials);
    });

    act(() => {
      result.current.logout();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);

    expect(
      sessionStorage.getItem(AUTH_TOKEN_KEY)
    ).toBeNull();
  });

  it("restores an existing session using the backend profile", async () => {
    sessionStorage.setItem(
      AUTH_TOKEN_KEY,
      "saved-token"
    );

    vi.mocked(authApi.getProfile).mockResolvedValue({
      user,
    });

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider }
    );

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    expect(authApi.getProfile).toHaveBeenCalledWith(
      "saved-token"
    );

    expect(result.current.user).toEqual(user);
    expect(result.current.token).toBe("saved-token");
    expect(result.current.isLoading).toBe(false);
  });

  it("removes an invalid or expired stored session on HTTP 401", async () => {
    sessionStorage.setItem(
      AUTH_TOKEN_KEY,
      "expired-token"
    );

    vi.mocked(authApi.getProfile).mockRejectedValue(
      new ApiError(401, "Invalid or expired token")
    );

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider }
    );

    await waitFor(() => {
      expect(
        sessionStorage.getItem(AUTH_TOKEN_KEY)
      ).toBeNull();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isLoading).toBe(false);
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
  });

  it("exposes the administrator role after login", async () => {
    vi.mocked(authApi.login).mockResolvedValue({
      message: "Login successful",
      token: "admin-token",
      user: {
        ...user,
        role: "ADMIN",
      },
    });

    const { result } = renderHook(
      () => useAuth(),
      { wrapper: AuthProvider }
    );

    await act(async () => {
      await result.current.login(credentials);
    });

    expect(result.current.user?.role).toBe("ADMIN");
    expect(result.current.isAuthenticated).toBe(true);
  });

  it("never exposes an unverified stored token before session restoration completes", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "unverified-token");

    let resolveProfile: ((value: ProfileResponse) => void) | undefined;
    vi.mocked(authApi.getProfile).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveProfile = resolve;
        })
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();

    resolveProfile?.({ user });

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    expect(result.current.token).toBe("unverified-token");
  });

  it("preserves the stored token without granting access on network or HTTP 5xx restoration errors", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "saved-token");
    vi.mocked(authApi.getProfile).mockRejectedValueOnce(
      new ApiError(0, "Unable to connect to the server")
    );

    const { result, unmount } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("saved-token");
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();

    unmount();

    vi.mocked(authApi.getProfile).mockRejectedValueOnce(
      new ApiError(503, "Service unavailable")
    );

    const secondMount = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await waitFor(() => {
      expect(secondMount.result.current.isLoading).toBe(false);
    });

    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("saved-token");
    expect(secondMount.result.current.isAuthenticated).toBe(false);
    expect(secondMount.result.current.user).toBeNull();
    expect(secondMount.result.current.token).toBeNull();
  });

  it("preserves the stored token and sets an access-denied recovery error when session restoration returns HTTP 403", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "saved-token");
    vi.mocked(authApi.getProfile).mockRejectedValueOnce(
      new ApiError(403, "Access denied")
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("saved-token");
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.sessionError).toBe("Access denied");
    expect(result.current.sessionExpiredMessage).toBeNull();
  });

  it("does not restore a session if a pending login resolves after logout", async () => {
    let resolveLogin: ((value: LoginResponse) => void) | undefined;
    vi.mocked(authApi.login).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        })
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    let loginPromise: Promise<unknown> | undefined;
    act(() => {
      loginPromise = result.current.login(credentials);
    });

    act(() => {
      result.current.logout();
    });

    resolveLogin?.({
      message: "Login successful",
      token: "stale-login-token",
      user,
    });

    await act(async () => {
      await loginPromise;
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
  });

  it("does not write to sessionStorage if a pending login resolves after AuthProvider unmounts", async () => {
    let resolveLogin: ((value: LoginResponse) => void) | undefined;
    vi.mocked(authApi.login).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        })
    );

    const { result, unmount } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    let loginPromise: Promise<unknown> | undefined;
    act(() => {
      loginPromise = result.current.login(credentials);
    });

    unmount();

    resolveLogin?.({
      message: "Login successful",
      token: "orphaned-token",
      user,
    });

    await loginPromise;

    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
  });

  it("does not let a stale session-restoration response overwrite a newer successful login", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "old-token");

    let resolveProfile: ((value: ProfileResponse) => void) | undefined;
    vi.mocked(authApi.getProfile).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveProfile = resolve;
        })
    );

    const newUser: User = {
      id: "user-2",
      name: "New User",
      email: "new@example.com",
      role: "ADMIN",
    };

    vi.mocked(authApi.login).mockResolvedValue({
      message: "Login successful",
      token: "new-token",
      user: newUser,
    });

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await act(async () => {
      await result.current.login(credentials);
    });

    await act(async () => {
      resolveProfile?.({ user });
      await Promise.resolve();
    });

    expect(result.current.user).toEqual(newUser);
    expect(result.current.token).toBe("new-token");
    expect(result.current.isAuthenticated).toBe(true);
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("new-token");
  });

  it("leaves clean unauthenticated state when a failed login supersedes session restoration", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "old-token");

    let rejectProfile: ((reason?: unknown) => void) | undefined;
    vi.mocked(authApi.getProfile).mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectProfile = reject;
        })
    );

    vi.mocked(authApi.login).mockRejectedValue(
      new ApiError(401, "Invalid email or password")
    );

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await act(async () => {
      await expect(
        result.current.login(credentials)
      ).rejects.toThrow("Invalid email or password");
    });

    await act(async () => {
      rejectProfile?.(new ApiError(401, "Invalid or expired token"));
      await Promise.resolve();
    });

    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isLoading).toBe(false);
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
  });

  it("cleans up its unauthorized handler when AuthProvider unmounts", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json(
        { message: "Invalid or expired token" },
        { status: 401 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:3000/api");

    vi.mocked(authApi.login).mockResolvedValue({
      message: "Login successful",
      token: "active-token",
      user,
    });

    const { result, unmount } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await act(async () => {
      await result.current.login(credentials);
    });

    unmount();

    sessionStorage.setItem(AUTH_TOKEN_KEY, "active-token");

    await expect(
      apiRequest("/events", { token: "active-token" })
    ).rejects.toMatchObject({ status: 401 });

    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBe("active-token");

    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("prevents overlapping retrySession calls from sending duplicate profile requests", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "saved-token");

    let resolveRetry: ((value: ProfileResponse) => void) | undefined;
    vi.mocked(authApi.getProfile)
      .mockRejectedValueOnce(new ApiError(0, "Unable to connect to the server"))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveRetry = resolve;
          })
      );

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.sessionError).toBe(
      "Unable to connect to the server"
    );

    let firstRetry: Promise<void> | undefined;
    let secondRetry: Promise<void> | undefined;

    act(() => {
      firstRetry = result.current.retrySession();
      secondRetry = result.current.retrySession();
    });

    expect(authApi.getProfile).toHaveBeenCalledTimes(2);

    resolveRetry?.({ user });

    await act(async () => {
      await Promise.all([firstRetry, secondRetry]);
    });

    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.sessionError).toBeNull();
  });

  it("does not restore a session if retrySession is superseded by logout", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "saved-token");

    let resolveRetry: ((value: ProfileResponse) => void) | undefined;
    vi.mocked(authApi.getProfile)
      .mockRejectedValueOnce(new ApiError(503, "Service unavailable"))
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveRetry = resolve;
          })
      );

    const { result } = renderHook(() => useAuth(), {
      wrapper: AuthProvider,
    });

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    let retryPromise: Promise<void> | undefined;
    act(() => {
      retryPromise = result.current.retrySession();
    });

    act(() => {
      result.current.logout();
    });

    resolveRetry?.({ user });

    await act(async () => {
      await retryPromise;
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(result.current.token).toBeNull();
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();
  });

  it("restores session and handles HTTP 401 invalidation cleanly under React StrictMode", async () => {
    sessionStorage.setItem(AUTH_TOKEN_KEY, "strict-token");
    vi.mocked(authApi.getProfile).mockResolvedValue({ user });

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json(
        { message: "Invalid or expired token" },
        { status: 401 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:3000/api");

    function StrictWrapper({ children }: { children: ReactNode }) {
      return (
        <StrictMode>
          <AuthProvider>{children}</AuthProvider>
        </StrictMode>
      );
    }

    const { result } = renderHook(() => useAuth(), {
      wrapper: StrictWrapper,
    });

    await waitFor(() => {
      expect(result.current.isAuthenticated).toBe(true);
    });

    await act(async () => {
      await expect(
        apiRequest("/events", { token: "strict-token" })
      ).rejects.toMatchObject({ status: 401 });
    });

    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.sessionExpiredMessage).toBe(
      "Your session has expired. Please sign in again."
    );
    expect(sessionStorage.getItem(AUTH_TOKEN_KEY)).toBeNull();

    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
});
