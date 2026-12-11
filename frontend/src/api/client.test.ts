import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { apiRequest, ApiError } from "./client";

describe("API client", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv(
      "VITE_API_BASE_URL",
      "http://localhost:3000/api"
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("sends a GET request to the configured API URL", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ events: [] })
    );

    const result = await apiRequest<{ events: unknown[] }>(
      "/events"
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/api/events",
      expect.objectContaining({
        method: "GET",
      })
    );

    expect(result).toEqual({ events: [] });
  });

  it("sends JSON data in a POST request", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { message: "User registered successfully" },
        { status: 201 }
      )
    );

    const body = {
      name: "Test User",
      email: "test@example.com",
      password: "TestPassword123",
    };

    await apiRequest("/auth/register", {
      method: "POST",
      body,
    });

    const options = fetchMock.mock.calls[0]?.[1];

    expect(options?.method).toBe("POST");
    expect(options?.body).toBe(JSON.stringify(body));

    expect(
      new Headers(options?.headers).get("Content-Type")
    ).toBe("application/json");
  });

  it("includes a bearer token for authenticated requests", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ events: [] })
    );

    await apiRequest("/events", {
      token: "test-token",
    });

    const options = fetchMock.mock.calls[0]?.[1];

    expect(
      new Headers(options?.headers).get("Authorization")
    ).toBe("Bearer test-token");
  });

  it("omits authorization when no token is provided", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ status: "ok" })
    );

    await apiRequest("/health");

    const options = fetchMock.mock.calls[0]?.[1];

    expect(
      new Headers(options?.headers).has("Authorization")
    ).toBe(false);
  });

  it("throws an API error containing the backend message", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { message: "Invalid email or password" },
        { status: 401 }
      )
    );

    await expect(
      apiRequest("/auth/login", {
        method: "POST",
        body: {},
      })
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 401,
      message: "Invalid email or password",
    });
  });

  it("throws an instance of ApiError for HTTP failures", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        { message: "Admin access required" },
        { status: 403 }
      )
    );

    await expect(
      apiRequest("/events")
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("handles non-JSON error responses", async () => {
    fetchMock.mockResolvedValue(
      new Response("Service unavailable", {
        status: 503,
      })
    );

    await expect(
      apiRequest("/events")
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 503,
      message: "Request failed (503)",
    });
  });

  it("handles network failures", async () => {
    fetchMock.mockRejectedValue(
      new TypeError("Failed to fetch")
    );

    await expect(
      apiRequest("/events")
    ).rejects.toMatchObject({
      name: "ApiError",
      status: 0,
      message: "Unable to connect to the server",
    });
  });

  it("handles successful empty responses", async () => {
    fetchMock.mockResolvedValue(
      new Response(null, { status: 204 })
    );

    const result = await apiRequest<void>(
      "/events/example-id",
      { method: "DELETE" }
    );

    expect(result).toBeUndefined();
  });

  it("avoids duplicate slashes in the API URL", async () => {
    vi.stubEnv(
      "VITE_API_BASE_URL",
      "http://localhost:3000/api/"
    );

    fetchMock.mockResolvedValue(
      Response.json({ events: [] })
    );

    await apiRequest("/events");

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/api/events",
      expect.any(Object)
    );
  });
});
