import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { generateToken } from "../src/auth/jwt.js";

describe("PUT /api/events/:id", () => {
  const adminEmail =
    `admin-update-${randomUUID()}@example.com`;

  const userEmail =
    `user-update-${randomUUID()}@example.com`;

  const originalCode = `EVT-${randomUUID()}`;
  const updatedCode = `EVT-${randomUUID()}`;
  const duplicateCode = `EVT-${randomUUID()}`;

  const originalEvent = {
    eventCode: originalCode,
    name: "Original Music Festival",
    venue: "Delhi Arena",
    category: "Music",
    dateTime: new Date(
      Date.now() + 7 * 86400000
    ).toISOString(),
    ticketPrice: 500,
    availableSeats: 100,
  };

  const updatedEvent = {
    eventCode: updatedCode,
    name: "Updated Music Festival",
    venue: "Mumbai Arena",
    category: "Entertainment",
    dateTime: new Date(
      Date.now() + 14 * 86400000
    ).toISOString(),
    ticketPrice: 750,
    availableSeats: 150,
  };

  let adminToken: string;
  let userToken: string;
  let eventId: string;
  let duplicateEventId: string;

  beforeAll(async () => {
    const admin = await prisma.user.create({
      data: {
        name: "Update Test Admin",
        email: adminEmail,
        passwordHash: "unused-test-placeholder",
        role: "ADMIN",
      },
    });

    const user = await prisma.user.create({
      data: {
        name: "Update Test User",
        email: userEmail,
        passwordHash: "unused-test-placeholder",
        role: "USER",
      },
    });

    adminToken = generateToken(admin.id);
    userToken = generateToken(user.id);

    const event = await prisma.event.create({
      data: originalEvent,
    });

    eventId = event.id;

    const duplicateEvent = await prisma.event.create({
      data: {
        ...originalEvent,
        eventCode: duplicateCode,
      },
    });

    duplicateEventId = duplicateEvent.id;
  });

  beforeEach(async () => {
    await prisma.event.update({
      where: { id: eventId },
      data: originalEvent,
    });
  });

  afterAll(async () => {
    try {
      await prisma.event.deleteMany({
        where: {
          id: {
            in: [eventId, duplicateEventId]
              .filter(Boolean),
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

  it("should allow an admin to update an event", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send(updatedEvent);

    expect(response.status).toBe(200);

    expect(response.body.event).toMatchObject({
      id: eventId,
      eventCode: updatedCode,
      name: updatedEvent.name,
      venue: updatedEvent.venue,
      category: updatedEvent.category,
      dateTime: updatedEvent.dateTime,
      availableSeats: updatedEvent.availableSeats,
    });

    expect(
      Number(response.body.event.ticketPrice)
    ).toBe(updatedEvent.ticketPrice);
  });

  it("should persist updated event details in PostgreSQL", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send(updatedEvent);

    expect(response.status).toBe(200);

    const storedEvent = await prisma.event.findUnique({
      where: { id: eventId },
    });

    expect(storedEvent).not.toBeNull();

    expect(storedEvent?.name).toBe(updatedEvent.name);
    expect(storedEvent?.eventCode).toBe(updatedCode);
    expect(storedEvent?.venue).toBe(updatedEvent.venue);
    expect(storedEvent?.category).toBe(updatedEvent.category);

    expect(storedEvent?.dateTime.toISOString())
      .toBe(updatedEvent.dateTime);

    expect(Number(storedEvent?.ticketPrice))
      .toBe(updatedEvent.ticketPrice);

    expect(storedEvent?.availableSeats)
      .toBe(updatedEvent.availableSeats);
  });

  it("should reject unauthenticated updates", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .send(updatedEvent);

    expect(response.status).toBe(401);
  });

  it("should reject updates from regular users", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${userToken}`)
      .send(updatedEvent);

    expect(response.status).toBe(403);
  });

  it("should return 404 for a nonexistent event", async () => {
    const response = await request(app)
      .put(`/api/events/${randomUUID()}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send(updatedEvent);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Event not found");
  });

  it("should reject a duplicate event code", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...updatedEvent,
        eventCode: duplicateCode,
      });

    expect(response.status).toBe(409);
  });

  it("should reject a negative ticket price", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...updatedEvent,
        ticketPrice: -100,
      });

    expect(response.status).toBe(400);
  });

  it("should reject negative available seats", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...updatedEvent,
        availableSeats: -10,
      });

    expect(response.status).toBe(400);
  });

  it("should reject an invalid event date", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...updatedEvent,
        dateTime: "invalid-date",
      });

    expect(response.status).toBe(400);
  });

  it("should reject missing required fields", async () => {
    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Incomplete Event",
      });

    expect(response.status).toBe(400);
  });
});
