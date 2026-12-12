import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  apiRequest,
  ApiError,
  setUnauthorizedHandler,
} from "./client";

describe("API client", () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    setUnauthorizedHandler(null);
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv(
      "VITE_API_BASE_URL",
      "http://localhost:3000/api"
    );
  });

  afterEach(() => {
    setUnauthorizedHandler(null);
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

  it("notifies the unauthorized handler with the token on authenticated HTTP 401 responses", async () => {
    const unauthorizedHandler = vi.fn();
    setUnauthorizedHandler(unauthorizedHandler);

    fetchMock.mockResolvedValue(
      Response.json(
        { message: "Invalid or expired token" },
        { status: 401 }
      )
    );

    await expect(
      apiRequest("/events", { token: "expired-token" })
    ).rejects.toMatchObject({
      status: 401,
      message: "Invalid or expired token",
    });

    expect(unauthorizedHandler).toHaveBeenCalledTimes(1);
    expect(unauthorizedHandler).toHaveBeenCalledWith(
      "expired-token"
    );
  });

  it("does not notify the unauthorized handler for unauthenticated 401 responses", async () => {
    const unauthorizedHandler = vi.fn();
    setUnauthorizedHandler(unauthorizedHandler);

    fetchMock.mockResolvedValue(
      Response.json(
        { message: "Invalid email or password" },
        { status: 401 }
      )
    );

    await expect(
      apiRequest("/auth/login", {
        method: "POST",
        body: { email: "user@example.com", password: "wrong" },
      })
    ).rejects.toMatchObject({
      status: 401,
      message: "Invalid email or password",
    });

    expect(unauthorizedHandler).not.toHaveBeenCalled();
  });

  it("does not notify the unauthorized handler for HTTP 403, HTTP 5xx, or network errors", async () => {
    const unauthorizedHandler = vi.fn();
    setUnauthorizedHandler(unauthorizedHandler);

    fetchMock.mockResolvedValueOnce(
      Response.json(
        { message: "Admin access required" },
        { status: 403 }
      )
    );
    await expect(
      apiRequest("/events", { token: "valid-token" })
    ).rejects.toMatchObject({ status: 403 });

    fetchMock.mockResolvedValueOnce(
      Response.json(
        { message: "Internal server error" },
        { status: 500 }
      )
    );
    await expect(
      apiRequest("/events", { token: "valid-token" })
    ).rejects.toMatchObject({ status: 500 });

    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(
      apiRequest("/events", { token: "valid-token" })
    ).rejects.toMatchObject({ status: 0 });

    expect(unauthorizedHandler).not.toHaveBeenCalled();
  });

  it("stops notifying the unauthorized handler after cleanup", async () => {
    const unauthorizedHandler = vi.fn();
    setUnauthorizedHandler(unauthorizedHandler);
    setUnauthorizedHandler(null);

    fetchMock.mockResolvedValue(
      Response.json(
        { message: "Invalid or expired token" },
        { status: 401 }
      )
    );

    await expect(
      apiRequest("/events", { token: "expired-token" })
    ).rejects.toMatchObject({ status: 401 });

    expect(unauthorizedHandler).not.toHaveBeenCalled();
  });
});
