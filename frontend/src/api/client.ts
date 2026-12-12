export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  token?: string;
}

export type UnauthorizedHandler = (token: string) => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;
let sessionGeneration = 0;

export function setUnauthorizedHandler(
  handler: UnauthorizedHandler | null
): void {
  unauthorizedHandler = handler;
}

export function clearUnauthorizedHandler(
  handler: UnauthorizedHandler
): void {
  if (unauthorizedHandler === handler) {
    unauthorizedHandler = null;
  }
}

export function advanceSessionGeneration(): void {
  sessionGeneration += 1;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function getApiBaseUrl(): string {
  const baseUrl =
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:3000/api";

  return baseUrl.replace(/\/+$/, "");
}

function getErrorMessage(
  data: unknown,
  status: number
): string {
  if (
    typeof data === "object" &&
    data !== null &&
    "message" in data &&
    typeof data.message === "string" &&
    data.message.trim()
  ) {
    return data.message;
  }

  return `Request failed (${status})`;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    token,
  } = options;

  const url =
    `${getApiBaseUrl()}/${path.replace(/^\/+/, "")}`;
  const requestGeneration = sessionGeneration;

  const headers = new Headers({
    Accept: "application/json",
  });

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const requestOptions: RequestInit = {
    method,
    headers,
  };

  if (body !== undefined) {
    requestOptions.body = JSON.stringify(body);
  }

  let response: Response;

  try {
    response = await fetch(url, requestOptions);
  } catch {
    throw new ApiError(
      0,
      "Unable to connect to the server"
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();

  let data: unknown;

  if (text.trim()) {
    try {
      data = JSON.parse(text);
    } catch {
      if (response.ok) {
        throw new ApiError(
          response.status,
          "Invalid response from the server"
        );
      }
    }
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      token &&
      unauthorizedHandler &&
      requestGeneration === sessionGeneration
    ) {
      unauthorizedHandler(token);
    }

    throw new ApiError(
      response.status,
      getErrorMessage(data, response.status)
    );
  }

  return data as T;
}
