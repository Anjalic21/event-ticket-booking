import { describe, expect, it } from "vitest";
import { validateConfig } from "../src/config/env.js";

const validEnvironment = {
  DATABASE_URL:
    "postgresql://event_app:example@127.0.0.1:5432/event_ticket_booking?schema=public",
  JWT_SECRET: "a".repeat(64),
  PORT: "3000",
  CORS_ORIGIN: "http://localhost:5173",
};

describe("Environment configuration", () => {
  it("should accept valid configuration", () => {
    const config = validateConfig(validEnvironment);

    expect(config.port).toBe(3000);
    expect(config.corsOrigin).toBe("http://localhost:5173");
  });

  it("should reject a missing database URL", () => {
    expect(() =>
      validateConfig({
        ...validEnvironment,
        DATABASE_URL: undefined,
      })
    ).toThrow();
  });

  it("should reject an invalid database URL", () => {
    expect(() =>
      validateConfig({
        ...validEnvironment,
        DATABASE_URL: "invalid-url",
      })
    ).toThrow();
  });

  it("should reject a non-PostgreSQL database URL", () => {
    expect(() =>
      validateConfig({
        ...validEnvironment,
        DATABASE_URL: "https://example.com",
      })
    ).toThrow();
  });

  it("should reject a missing JWT secret", () => {
    expect(() =>
      validateConfig({
        ...validEnvironment,
        JWT_SECRET: undefined,
      })
    ).toThrow();
  });

  it("should reject a short JWT secret", () => {
    expect(() =>
      validateConfig({
        ...validEnvironment,
        JWT_SECRET: "short",
      })
    ).toThrow();
  });

  it("should reject a placeholder JWT secret", () => {
    expect(() =>
      validateConfig({
        ...validEnvironment,
        JWT_SECRET: "REPLACE_WITH_GENERATED_SECRET_VALUE",
      })
    ).toThrow();
  });

  it("should reject a non-numeric port", () => {
    expect(() =>
      validateConfig({
        ...validEnvironment,
        PORT: "invalid",
      })
    ).toThrow();
  });

  it("should reject a port outside the valid range", () => {
    expect(() =>
      validateConfig({
        ...validEnvironment,
        PORT: "65536",
      })
    ).toThrow();
  });

  it("should reject a fractional port", () => {
    expect(() =>
      validateConfig({
        ...validEnvironment,
        PORT: "3000.5",
      })
    ).toThrow();
  });

  it("should default to port 3000", () => {
    const config = validateConfig({
      ...validEnvironment,
      PORT: undefined,
    });

    expect(config.port).toBe(3000);
  });

  it("should reject an invalid CORS origin", () => {
    expect(() =>
      validateConfig({
        ...validEnvironment,
        CORS_ORIGIN: "invalid-origin",
      })
    ).toThrow();
  });

  it("should reject a wildcard CORS origin", () => {
    expect(() =>
      validateConfig({
        ...validEnvironment,
        CORS_ORIGIN: "*",
      })
    ).toThrow();
  });

  it("should default to the local frontend origin", () => {
    const config = validateConfig({
      ...validEnvironment,
      CORS_ORIGIN: undefined,
    });

    expect(config.corsOrigin).toBe("http://localhost:5173");
  });
});
