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

import type { User } from "../types/auth";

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

  it("removes an invalid or expired stored session", async () => {
    sessionStorage.setItem(
      AUTH_TOKEN_KEY,
      "expired-token"
    );

    vi.mocked(authApi.getProfile).mockRejectedValue(
      new Error("Invalid or expired token")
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
});
