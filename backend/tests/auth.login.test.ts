import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

describe("POST /api/auth/login", () => {
  const email = `login-${randomUUID()}@example.com`;
  const password = "ExamplePassword123!";

  beforeAll(async () => {
    await prisma.user.create({
      data: {
        name: "Login Test User",
        email,
        passwordHash: await bcrypt.hash(password, 12),
      },
    });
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

  it("should log in with valid credentials", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email, password });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.token.length).toBeGreaterThan(0);

    expect(response.body.user).toMatchObject({
      name: "Login Test User",
      email,
      role: "USER",
    });

    expect(response.body.user).not.toHaveProperty("passwordHash");
    expect(response.body.user).not.toHaveProperty("password");
  });

  it("should reject an incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email,
        password: "IncorrectPassword123!",
      });

    expect(response.status).toBe(401);
    expect(response.body).not.toHaveProperty("token");
  });

  it("should reject an unregistered email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: `unknown-${randomUUID()}@example.com`,
        password,
      });

    expect(response.status).toBe(401);
    expect(response.body).not.toHaveProperty("token");
  });

  it("should reject an invalid email format", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "invalid-email",
        password,
      });

    expect(response.status).toBe(400);
  });

  it("should reject a missing password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ email });

    expect(response.status).toBe(400);
  });
});
