import { requireAdmin } from "../src/middleware/admin.middleware.js";
import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest";
import express from "express";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { prisma } from "../src/lib/prisma.js";
import { generateToken } from "../src/auth/jwt.js";
import { authenticate } from "../src/middleware/auth.middleware.js";

describe("Admin authorization middleware", () => {
  const testApp = express();

  const userEmail = `user-${randomUUID()}@example.com`;
  const adminEmail = `admin-${randomUUID()}@example.com`;

  let userId: string;
  let adminId: string;

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: "Regular Test User",
        email: userEmail,
        passwordHash: "unused-test-placeholder",
        role: "USER",
      },
    });

    const admin = await prisma.user.create({
      data: {
        name: "Admin Test User",
        email: adminEmail,
        passwordHash: "unused-test-placeholder",
        role: "ADMIN",
      },
    });

    userId = user.id;
    adminId = admin.id;

    testApp.get(
      "/admin-only",
      authenticate,
      requireAdmin,
      (_req, res) => {
        res.status(200).json({
          message: "Admin access granted",
        });
      }
    );

    let unauthenticatedRouteExecuted = false;

    testApp.get(
      "/admin-without-auth",
      requireAdmin,
      (_req, res) => {
        unauthenticatedRouteExecuted = true;
        res.status(200).json({
          message: "Admin access granted",
        });
      }
    );

    testApp.get(
      "/admin-without-auth-status",
      (_req, res) => {
        res.status(200).json({
          executed: unauthenticatedRouteExecuted,
        });
      }
    );
  });

  afterAll(async () => {
    try {
      await prisma.user.deleteMany({
        where: {
          email: {
            in: [userEmail, adminEmail],
          },
        },
      });
    } finally {
      await prisma.$disconnect();
    }
  });

  it("should allow authenticated admin users", async () => {
    const response = await request(testApp)
      .get("/admin-only")
      .set(
        "Authorization",
        `Bearer ${generateToken(adminId)}`
      );

    expect(response.status).toBe(200);
  });

  it("should reject authenticated regular users", async () => {
    const response = await request(testApp)
      .get("/admin-only")
      .set(
        "Authorization",
        `Bearer ${generateToken(userId)}`
      );

    expect(response.status).toBe(403);
  });

  it("should reject unauthenticated requests", async () => {
    const response = await request(testApp)
      .get("/admin-only");

    expect(response.status).toBe(401);
  });

  it("should reject requests with invalid tokens", async () => {
    const response = await request(testApp)
      .get("/admin-only")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it("should reject an admin whose role has been changed to USER", async () => {
    const token = generateToken(adminId);

    await prisma.user.update({
      where: { id: adminId },
      data: { role: "USER" },
    });

    try {
      const response = await request(testApp)
        .get("/admin-only")
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(403);
    } finally {
      await prisma.user.update({
        where: { id: adminId },
        data: { role: "ADMIN" },
      });
    }
  });

  it("should fail closed with 401 when requireAdmin runs without authentication context", async () => {
    const response = await request(testApp).get(
      "/admin-without-auth"
    );

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(
      "Authentication required"
    );

    const statusResponse = await request(testApp).get(
      "/admin-without-auth-status"
    );
    expect(statusResponse.body.executed).toBe(false);
  });
});
