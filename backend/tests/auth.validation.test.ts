import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";

describe("Registration validation and security", () => {
  const emails: string[] = [];

  function validUser() {
    const email = `test-${randomUUID()}@example.com`;
    emails.push(email);

    return {
      name: "Test User",
      email,
      password: "ExamplePassword123!",
    };
  }

  afterAll(async () => {
    try {
      await prisma.user.deleteMany({
        where: {
          email: { in: emails },
        },
      });
    } finally {
      await prisma.$disconnect();
    }
  });

  it("should reject duplicate email registration", async () => {
    const user = validUser();

    const first = await request(app)
      .post("/api/auth/register")
      .send(user);

    expect(first.status).toBe(201);

    const second = await request(app)
      .post("/api/auth/register")
      .send(user);

    expect(second.status).toBe(409);
  });

  it("should reject an invalid email address", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser(),
        email: "invalid-email",
      });

    expect(response.status).toBe(400);
  });

  it("should reject missing required fields", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({});

    expect(response.status).toBe(400);
  });

  it("should reject a short password", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser(),
        password: "123",
      });

    expect(response.status).toBe(400);
  });

  it("should prevent users from assigning themselves ADMIN role", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser(),
        role: "ADMIN",
      });

    expect(response.status).toBe(400);
  });

  it("should store a verifiable bcrypt password hash", async () => {
    const user = validUser();

    const response = await request(app)
      .post("/api/auth/register")
      .send(user);

    expect(response.status).toBe(201);

    const savedUser = await prisma.user.findUniqueOrThrow({
      where: { email: user.email },
    });

    expect(
      await bcrypt.compare(user.password, savedUser.passwordHash)
    ).toBe(true);

    expect(
      await bcrypt.compare("IncorrectPassword", savedUser.passwordHash)
    ).toBe(false);
  });

  it("should normalize email addresses", async () => {
    const user = validUser();

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...user,
        email: ` ${user.email.toUpperCase()} `,
      });

    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe(user.email);
  });

  it("should reject passwords exceeding bcrypt byte limit", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        ...validUser(),
        password: "a".repeat(73),
      });

    expect(response.status).toBe(400);
  });
});
