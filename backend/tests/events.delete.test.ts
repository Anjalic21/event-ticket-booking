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

describe("DELETE /api/events/:id", () => {
  const prefix = `DELETE-${randomUUID()}`;

  const adminEmail =
    `admin-${randomUUID()}@example.com`;

  const userEmail =
    `user-${randomUUID()}@example.com`;

  let adminToken: string;
  let userToken: string;
  let userId: string;
  let eventId: string;
  let bookedEventId: string;

  beforeAll(async () => {
    const admin = await prisma.user.create({
      data: {
        name: "Delete Test Admin",
        email: adminEmail,
        passwordHash: "unused-test-placeholder",
        role: "ADMIN",
      },
    });

    const user = await prisma.user.create({
      data: {
        name: "Delete Test User",
        email: userEmail,
        passwordHash: "unused-test-placeholder",
        role: "USER",
      },
    });

    adminToken = generateToken(admin.id);
    userToken = generateToken(user.id);
    userId = user.id;

    const event = await prisma.event.create({
      data: {
        eventCode: `${prefix}-AVAILABLE`,
        name: "Event To Delete",
        venue: "Delhi Arena",
        category: "Music",
        dateTime: new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000
        ),
        ticketPrice: 500,
        availableSeats: 100,
      },
    });

    eventId = event.id;

    const bookedEvent = await prisma.event.create({
      data: {
        eventCode: `${prefix}-BOOKED`,
        name: "Event With Bookings",
        venue: "Mumbai Arena",
        category: "Music",
        dateTime: new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000
        ),
        ticketPrice: 500,
        availableSeats: 98,
      },
    });

    bookedEventId = bookedEvent.id;

    await prisma.booking.create({
      data: {
        userId,
        eventId: bookedEventId,
        ticketCount: 2,
        totalPrice: 1000,
        status: "CONFIRMED",
      },
    });
  });

  afterAll(async () => {
    try {
      await prisma.booking.deleteMany({
        where: {
          userId,
          eventId: bookedEventId,
        },
      });

      await prisma.event.deleteMany({
        where: {
          eventCode: {
            in: [
              `${prefix}-AVAILABLE`,
              `${prefix}-BOOKED`,
            ],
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

  it("should reject unauthenticated deletion", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`);

    expect(response.status).toBe(401);
  });

  it("should reject deletion by regular users", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set(
        "Authorization",
        `Bearer ${userToken}`
      );

    expect(response.status).toBe(403);
  });

  it("should return 404 for a nonexistent event", async () => {
    const response = await request(app)
      .delete(`/api/events/${randomUUID()}`)
      .set(
        "Authorization",
        `Bearer ${adminToken}`
      );

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      "Event not found"
    );
  });

  it("should reject deletion of an event with bookings", async () => {
    const response = await request(app)
      .delete(`/api/events/${bookedEventId}`)
      .set(
        "Authorization",
        `Bearer ${adminToken}`
      );

    expect(response.status).toBe(409);

    const storedEvent = await prisma.event.findUnique({
      where: {
        id: bookedEventId,
      },
    });

    expect(storedEvent).not.toBeNull();

    const bookingCount = await prisma.booking.count({
      where: {
        eventId: bookedEventId,
        userId,
      },
    });

    expect(bookingCount).toBe(1);
  });

  it("should allow an admin to delete an event and remove it from PostgreSQL", async () => {
    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set(
        "Authorization",
        `Bearer ${adminToken}`
      );

    expect(response.status).toBe(200);

    expect(response.body.message).toBe(
      "Event deleted successfully"
    );

    const storedEvent = await prisma.event.findUnique({
      where: {
        id: eventId,
      },
    });

    expect(storedEvent).toBeNull();
  });
});
