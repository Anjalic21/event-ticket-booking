import { describe, expect, it } from "vitest";
import jwt from "jsonwebtoken";
import { randomUUID, randomBytes } from "node:crypto";
import {
  generateToken,
  verifyToken as verifyJwtToken,
} from "../src/auth/jwt.js";

describe("JWT token generation", () => {
  const userId = randomUUID();

  function verifyToken(token: string) {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("Test JWT secret is missing");
    }

    return jwt.verify(token, secret, {
      algorithms: ["HS256"],
      issuer: "event-ticket-booking",
      audience: "event-ticket-booking-api",
    }) as jwt.JwtPayload;
  }

  it("should generate a correctly signed token", () => {
    const token = generateToken(userId);

    expect(() => verifyToken(token)).not.toThrow();
  });

  it("should contain the correct user ID", () => {
    const payload = verifyToken(generateToken(userId));

    expect(payload.sub).toBe(userId);
  });

  it("should expire after one hour", () => {
    const payload = verifyToken(generateToken(userId));

    expect(payload.iat).toEqual(expect.any(Number));
    expect(payload.exp).toEqual(expect.any(Number));
    expect(payload.exp! - payload.iat!).toBe(3600);
  });

  it("should contain the correct issuer and audience", () => {
    const payload = verifyToken(generateToken(userId));

    expect(payload.iss).toBe("event-ticket-booking");
    expect(payload.aud).toBe("event-ticket-booking-api");
  });

  it("should reject verification with an incorrect secret", () => {
    const token = generateToken(userId);
    const wrongSecret = randomBytes(32).toString("hex");

    expect(() => jwt.verify(token, wrongSecret, {
      algorithms: ["HS256"],
    })).toThrow();
  });

  it("should reject an expired token", () => {
    const token = generateToken(userId);
    const payload = verifyToken(token);

    expect(() => jwt.verify(token, process.env.JWT_SECRET!, {
      algorithms: ["HS256"],
      clockTimestamp: payload.exp! + 1,
    })).toThrow(jwt.TokenExpiredError);
  });
});

describe("Production JWT verifyToken and secret safeguards", () => {
  const userId = randomUUID();

  function withJwtSecret(
    value: string | undefined,
    assertion: () => void
  ) {
    const originalSecret = process.env.JWT_SECRET;

    if (value === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = value;
    }

    try {
      assertion();
    } finally {
      if (originalSecret === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = originalSecret;
      }
    }
  }

  it("should verify a valid token using production verifyToken and return the subject", () => {
    const token = generateToken(userId);

    expect(verifyJwtToken(token)).toBe(userId);
  });

  it("should reject a signed token missing the required subject claim", () => {
    const tokenWithoutSubject = jwt.sign(
      {},
      process.env.JWT_SECRET!,
      {
        algorithm: "HS256",
        expiresIn: "1h",
        issuer: "event-ticket-booking",
        audience: "event-ticket-booking-api",
      }
    );

    expect(() => verifyJwtToken(tokenWithoutSubject)).toThrow(
      "Invalid token payload"
    );
  });

  it("should reject a signed token missing the required expiration claim", () => {
    const tokenWithoutExpiration = jwt.sign(
      {},
      process.env.JWT_SECRET!,
      {
        subject: userId,
        algorithm: "HS256",
        issuer: "event-ticket-booking",
        audience: "event-ticket-booking-api",
      }
    );

    expect(() => verifyJwtToken(tokenWithoutExpiration)).toThrow(
      "Invalid token payload"
    );
  });

  it("should reject token operations when JWT_SECRET is missing", () => {
    const validToken = generateToken(userId);

    withJwtSecret(undefined, () => {
      expect(() => generateToken(userId)).toThrow(
        "JWT_SECRET is missing or too short"
      );
      expect(() => verifyJwtToken(validToken)).toThrow(
        "JWT_SECRET is missing or too short"
      );
    });
  });

  it("should reject token operations when JWT_SECRET is shorter than 32 UTF-8 bytes", () => {
    const validToken = generateToken(userId);
    const shortSecret = "synthetic-short-secret";

    withJwtSecret(shortSecret, () => {
      expect(() => generateToken(userId)).toThrow(
        "JWT_SECRET is missing or too short"
      );
      expect(() => verifyJwtToken(validToken)).toThrow(
        "JWT_SECRET is missing or too short"
      );
    });
  });
});
