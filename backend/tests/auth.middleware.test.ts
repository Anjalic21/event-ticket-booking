import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { randomUUID, randomBytes } from "node:crypto";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { generateToken } from "../src/auth/jwt.js";

describe("Authentication middleware", () => {
  const email = `middleware-${randomUUID()}@example.com`;
  let userId: string;

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: "Middleware Test User",
        email,
        passwordHash: "unused-test-placeholder",
      },
    });

    userId = user.id;
  });

  afterAll(async () => {
    try {
      await prisma.user.deleteMany({
        where: { email },
      });
    } finally {
      await prisma.$disconnect();
    }
  });

  it("should return the authenticated user's profile", async () => {
    const token = generateToken(userId);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);

    expect(response.body.user).toMatchObject({
      id: userId,
      name: "Middleware Test User",
      email,
      role: "USER",
    });

    expect(response.body.user).not.toHaveProperty("passwordHash");
    expect(response.body.user).not.toHaveProperty("password");
  });

  it("should reject requests without a token", async () => {
    const response = await request(app)
      .get("/api/auth/me");

    expect(response.status).toBe(401);
  });

  it("should reject an invalid token", async () => {
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it("should reject an incorrectly formatted authorization header", async () => {
    const token = generateToken(userId);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Basic ${token}`);

    expect(response.status).toBe(401);
  });

  it("should reject a token signed with the wrong secret", async () => {
    const token = jwt.sign(
      {},
      randomBytes(32).toString("hex"),
      {
        subject: userId,
        algorithm: "HS256",
        expiresIn: "1h",
        issuer: "event-ticket-booking",
        audience: "event-ticket-booking-api",
      }
    );

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
  });

  it("should reject an expired token", async () => {
    const token = jwt.sign(
      {},
      process.env.JWT_SECRET!,
      {
        subject: userId,
        algorithm: "HS256",
        expiresIn: -60,
        issuer: "event-ticket-booking",
        audience: "event-ticket-booking-api",
      }
    );

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
  });

  it("should reject a token belonging to a nonexistent user", async () => {
    const token = generateToken(randomUUID());

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
  });
});
