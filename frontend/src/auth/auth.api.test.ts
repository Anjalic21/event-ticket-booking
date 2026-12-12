import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiRequest } from "../api/client";
import {
  register,
  login,
  getProfile,
} from "./auth.api";

vi.mock("../api/client", () => ({
  apiRequest: vi.fn(),
}));

const requestMock = vi.mocked(apiRequest);

const user = {
  id: "user-1",
  name: "Test User",
  email: "user@example.test",
  role: "USER",
};

describe("Authentication API", () => {
  beforeEach(() => {
    requestMock.mockReset();
  });

  it("registers a new user", async () => {
    const input = {
      name: "Test User",
      email: "user@example.test",
      password: "TestPassword123",
    };

    const response = {
      message: "User registered successfully",
      user,
    };

    requestMock.mockResolvedValue(response);

    expect(await register(input)).toEqual(response);

    expect(requestMock).toHaveBeenCalledWith(
      "/auth/register",
      {
        method: "POST",
        body: input,
      }
    );
  });

  it("logs in a registered user", async () => {
    const input = {
      email: "user@example.test",
      password: "TestPassword123",
    };

    const response = {
      message: "Login successful",
      token: "mock-jwt-token",
      user,
    };

    requestMock.mockResolvedValue(response);

    expect(await login(input)).toEqual(response);

    expect(requestMock).toHaveBeenCalledWith(
      "/auth/login",
      {
        method: "POST",
        body: input,
      }
    );
  });

  it("fetches the authenticated user profile", async () => {
    const response = { user };

    requestMock.mockResolvedValue(response);

    expect(
      await getProfile("mock-jwt-token")
    ).toEqual(response);

    expect(requestMock).toHaveBeenCalledWith(
      "/auth/me",
      {
        token: "mock-jwt-token",
      }
    );
  });

  it("propagates registration errors", async () => {
    requestMock.mockRejectedValue(
      new Error("Email already registered")
    );

    await expect(
      register({
        name: "Test User",
        email: "user@example.test",
        password: "TestPassword123",
      })
    ).rejects.toThrow("Email already registered");
  });

  it("propagates invalid login errors", async () => {
    requestMock.mockRejectedValue(
      new Error("Invalid email or password")
    );

    await expect(
      login({
        email: "user@example.test",
        password: "WrongPassword",
      })
    ).rejects.toThrow("Invalid email or password");
  });

  it("propagates expired session errors", async () => {
    requestMock.mockRejectedValue(
      new Error("Invalid or expired token")
    );

    await expect(
      getProfile("expired-token")
    ).rejects.toThrow("Invalid or expired token");
  });
});
