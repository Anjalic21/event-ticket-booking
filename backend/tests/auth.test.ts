import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

describe("POST /api/auth/register", () => {
  const email = `registration-${randomUUID()}@example.com`;

  afterAll(async () => {
    try {
      await prisma.user.deleteMany({
        where: { email },
      });
    } finally {
      await prisma.$disconnect();
    }
  });

  it("should register a new user with valid details", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        email,
        password: "ExamplePassword123!",
      });

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      name: "Test User",
      email,
      role: "USER",
    });
    expect(response.body.user).not.toHaveProperty("passwordHash");
    expect(response.body.user).not.toHaveProperty("password");

    const savedUser = await prisma.user.findUnique({
      where: { email },
    });

    expect(savedUser).not.toBeNull();
    expect(savedUser?.passwordHash).toBeTruthy();
    expect(savedUser?.passwordHash).not.toBe("ExamplePassword123!");
  });
});
