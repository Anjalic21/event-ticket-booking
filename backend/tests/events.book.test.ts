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

describe("POST /api/events/:id/book", () => {
  const prefix = randomUUID();

  const userEmail = `booking-${prefix}@example.com`;

  let userId: string;
  let userToken: string;
  let eventId: string;
  let pastEventId: string;
  let soldOutEventId: string;

  const eventData = {
    name: "Music Festival",
    venue: "Delhi Arena",
    category: "Music",
    dateTime: new Date(
      Date.now() + 7 * 86400000
    ),
    ticketPrice: 499.99,
    availableSeats: 10,
  };

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: "Booking Test User",
        email: userEmail,
        passwordHash: "unused-test-placeholder",
        role: "USER",
      },
    });

    userId = user.id;
    userToken = generateToken(user.id);

    const event = await prisma.event.create({
      data: {
        ...eventData,
        eventCode: `${prefix}-upcoming`,
      },
    });

    eventId = event.id;

    const pastEvent = await prisma.event.create({
      data: {
        ...eventData,
        eventCode: `${prefix}-past`,
        dateTime: new Date(
          Date.now() - 86400000
        ),
      },
    });

    pastEventId = pastEvent.id;

    const soldOutEvent = await prisma.event.create({
      data: {
        ...eventData,
        eventCode: `${prefix}-sold-out`,
        availableSeats: 0,
      },
    });

    soldOutEventId = soldOutEvent.id;
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany({
      where: { userId },
    });

    await prisma.event.update({
      where: { id: eventId },
      data: { availableSeats: 10 },
    });
  });

  afterAll(async () => {
    try {
      if (userId) {
        await prisma.booking.deleteMany({
          where: { userId },
        });
      }

      await prisma.event.deleteMany({
        where: {
          eventCode: {
            in: [
              `${prefix}-upcoming`,
              `${prefix}-past`,
              `${prefix}-sold-out`,
            ],
          },
        },
      });

      await prisma.user.deleteMany({
        where: { email: userEmail },
      });
    } finally {
      await prisma.$disconnect();
    }
  });

  function book(
    id: string,
    ticketCount: number
  ) {
    return request(app)
      .post(`/api/events/${id}/book`)
      .set(
        "Authorization",
        `Bearer ${userToken}`
      )
      .send({ ticketCount });
  }

  it("should successfully book tickets", async () => {
    const response = await book(eventId, 3);

    expect(response.status).toBe(201);

    expect(response.body.booking).toMatchObject({
      userId,
      eventId,
      ticketCount: 3,
      status: "CONFIRMED",
    });

    expect(response.body.booking.id).toBeDefined();
    expect(response.body.booking.bookedAt).toBeDefined();
  });

  it("should calculate the correct total price", async () => {
    const response = await book(eventId, 3);

    expect(response.status).toBe(201);

    expect(
      Number(response.body.booking.totalPrice)
    ).toBe(1499.97);
  });

  it("should deduct the booked seats", async () => {
    const response = await book(eventId, 3);

    expect(response.status).toBe(201);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    expect(event?.availableSeats).toBe(7);
  });

  it("should persist the booking in PostgreSQL", async () => {
    const response = await book(eventId, 2);

    expect(response.status).toBe(201);

    const booking = await prisma.booking.findUnique({
      where: {
        id: response.body.booking.id,
      },
    });

    expect(booking).not.toBeNull();
    expect(booking?.userId).toBe(userId);
    expect(booking?.eventId).toBe(eventId);
    expect(booking?.ticketCount).toBe(2);
    expect(booking?.status).toBe("CONFIRMED");
    expect(Number(booking?.totalPrice)).toBe(999.98);
  });

  it("should reject unauthenticated booking", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .send({ ticketCount: 1 });

    expect(response.status).toBe(401);
  });

  it("should reject booking a nonexistent event", async () => {
    const response = await book(randomUUID(), 1);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      "Event not found"
    );
  });

  it.each([0, -1, 1.5])(
    "should reject invalid ticket count %s",
    async (ticketCount) => {
      const response = await book(
        eventId,
        ticketCount
      );

      expect(response.status).toBe(400);
    }
  );

  it("should reject a missing ticket count", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set(
        "Authorization",
        `Bearer ${userToken}`
      )
      .send({});

    expect(response.status).toBe(400);
  });

  it("should reject insufficient seats without changing inventory", async () => {
    const response = await book(eventId, 11);

    expect(response.status).toBe(409);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    expect(event?.availableSeats).toBe(10);

    const count = await prisma.booking.count({
      where: { userId, eventId },
    });

    expect(count).toBe(0);
  });

  it("should reject booking a sold-out event", async () => {
    const response = await book(
      soldOutEventId,
      1
    );

    expect(response.status).toBe(409);
  });

  it("should reject booking a past event", async () => {
    const response = await book(
      pastEventId,
      1
    );

    expect(response.status).toBe(409);
  });

  it("should prevent overbooking during concurrent requests", async () => {
    const responses = await Promise.all([
      book(eventId, 7),
      book(eventId, 7),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([201, 409]);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    expect(event?.availableSeats).toBe(3);

    const bookings = await prisma.booking.findMany({
      where: { userId, eventId },
    });

    expect(bookings).toHaveLength(1);
    expect(bookings[0].ticketCount).toBe(7);
  });
});
