import {
  afterAll,
  beforeAll,
  describe,
  expect,
  it,
} from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { generateToken } from "../src/auth/jwt.js";

describe("POST /api/events", () => {
  const adminEmail = `admin-${randomUUID()}@example.com`;
  const userEmail = `user-${randomUUID()}@example.com`;

  const eventCodes: string[] = [];

  let adminToken: string;
  let userToken: string;

  function validEvent() {
    const eventCode = `EVT-${randomUUID()}`;

    eventCodes.push(eventCode);

    return {
      eventCode,
      name: "Technology Conference",
      venue: "Convention Centre",
      category: "Technology",
      dateTime: new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
      ).toISOString(),
      ticketPrice: 499.99,
      availableSeats: 100,
    };
  }

  beforeAll(async () => {
    const admin = await prisma.user.create({
      data: {
        name: "Event Admin",
        email: adminEmail,
        passwordHash: "unused-test-placeholder",
        role: "ADMIN",
      },
    });

    const user = await prisma.user.create({
      data: {
        name: "Regular User",
        email: userEmail,
        passwordHash: "unused-test-placeholder",
        role: "USER",
      },
    });

    adminToken = generateToken(admin.id);
    userToken = generateToken(user.id);
  });

  afterAll(async () => {
    try {
      await prisma.event.deleteMany({
        where: {
          eventCode: {
            in: eventCodes,
          },
        },
      });

      await prisma.user.deleteMany({
        where: {
          email: {
            in: [adminEmail, userEmail],
          },
        },
      });
    } finally {
      await prisma.$disconnect();
    }
  });

  it("should allow an admin to create an event", async () => {
    const event = validEvent();

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(event);

    expect(response.status).toBe(201);

    expect(response.body.event).toMatchObject({
      id: expect.any(String),
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      availableSeats: event.availableSeats,
    });

    const savedEvent = await prisma.event.findUnique({
      where: {
        eventCode: event.eventCode,
      },
    });

    expect(savedEvent).not.toBeNull();
    expect(savedEvent?.name).toBe(event.name);
    expect(savedEvent?.ticketPrice.toString()).toBe("499.99");
    expect(savedEvent?.availableSeats).toBe(100);
    expect(savedEvent?.dateTime.toISOString()).toBe(
      event.dateTime
    );
  });

  it("should reject event creation by regular users", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${userToken}`)
      .send(validEvent());

    expect(response.status).toBe(403);
  });

  it("should reject unauthenticated event creation", async () => {
    const response = await request(app)
      .post("/api/events")
      .send(validEvent());

    expect(response.status).toBe(401);
  });

  it("should reject duplicate event codes", async () => {
    const event = validEvent();

    const first = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(event);

    expect(first.status).toBe(201);

    const second = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send(event);

    expect(second.status).toBe(409);
  });

  it("should reject missing required fields", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({});

    expect(response.status).toBe(400);
  });

  it("should reject negative ticket prices", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent(),
        ticketPrice: -100,
      });

    expect(response.status).toBe(400);
  });

  it("should reject negative available seats", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent(),
        availableSeats: -10,
      });

    expect(response.status).toBe(400);
  });

  it("should reject fractional available seats", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent(),
        availableSeats: 10.5,
      });

    expect(response.status).toBe(400);
  });

  it("should reject an invalid event date", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...validEvent(),
        dateTime: "invalid-date",
      });

    expect(response.status).toBe(400);
  });
});
