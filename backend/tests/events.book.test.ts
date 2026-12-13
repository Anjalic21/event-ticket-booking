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

  function sendBookPayload(
    id: string,
    payload: Record<string, unknown>,
    token: string | null = userToken
  ) {
    const req = request(app).post(`/api/events/${id}/book`);

    if (token !== null) {
      req.set("Authorization", `Bearer ${token}`);
    }

    return req.send(payload);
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

  it("should accept the tickets alias payload, deduct inventory, and calculate exact total price", async () => {
    const response = await sendBookPayload(eventId, {
      tickets: 2,
    });

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({
      userId,
      eventId,
      ticketCount: 2,
      status: "CONFIRMED",
    });
    expect(Number(response.body.booking.totalPrice)).toBe(999.98);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });
    expect(event?.availableSeats).toBe(8);

    const booking = await prisma.booking.findUnique({
      where: { id: response.body.booking.id },
    });
    expect(booking?.ticketCount).toBe(2);
    expect(Number(booking?.totalPrice)).toBe(999.98);
  });

  it("should reject payloads containing both ticketCount and tickets even when values match", async () => {
    const response = await sendBookPayload(eventId, {
      ticketCount: 2,
      tickets: 2,
    });

    expect(response.status).toBe(400);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });
    expect(event?.availableSeats).toBe(10);

    const bookingCount = await prisma.booking.count({
      where: { userId, eventId },
    });
    expect(bookingCount).toBe(0);
  });

  it("should reject booking when calculated total price exceeds Decimal(12, 2) limit and roll back inventory", async () => {
    const highPriceEvent = await prisma.event.create({
      data: {
        ...eventData,
        eventCode: `${prefix}-price-limit`,
        ticketPrice: "6000000000.00",
        availableSeats: 5,
      },
    });

    try {
      const response = await book(highPriceEvent.id, 2);

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "Booking total exceeds the supported price limit"
      );

      const unchangedHighPriceEvent =
        await prisma.event.findUnique({
          where: { id: highPriceEvent.id },
        });
      expect(unchangedHighPriceEvent?.availableSeats).toBe(5);

      const attemptedBookings = await prisma.booking.count({
        where: { userId, eventId: highPriceEvent.id },
      });
      expect(attemptedBookings).toBe(0);

      const baselineEvent = await prisma.event.findUnique({
        where: { id: eventId },
      });
      expect(baselineEvent?.availableSeats).toBe(10);
    } finally {
      await prisma.booking.deleteMany({
        where: { eventId: highPriceEvent.id },
      });
      await prisma.event.deleteMany({
        where: { id: highPriceEvent.id },
      });
    }
  });

  it.each([
    ["missing quantity", {}],
    ["zero tickets", { tickets: 0 }],
    ["negative tickets", { tickets: -2 }],
    ["fractional tickets", { tickets: 1.5 }],
    ["string tickets", { tickets: "2" }],
    ["null tickets", { tickets: null }],
    ["out-of-range tickets", { tickets: 2147483648 }],
    ["string ticketCount", { ticketCount: "2" }],
    ["null ticketCount", { ticketCount: null }],
    ["out-of-range ticketCount", { ticketCount: 2147483648 }],
    ["unknown extra field with tickets", { tickets: 2, extra: true }],
    ["unknown extra field with ticketCount", { ticketCount: 2, extra: true }],
    ["unrecognized quantity field", { seats: 2 }],
  ])(
    "should reject %s without modifying inventory or creating bookings",
    async (_label, payload) => {
      const response = await sendBookPayload(eventId, payload);

      expect(response.status).toBe(400);

      const event = await prisma.event.findUnique({
        where: { id: eventId },
      });
      expect(event?.availableSeats).toBe(10);

      const bookingCount = await prisma.booking.count({
        where: { userId, eventId },
      });
      expect(bookingCount).toBe(0);
    }
  );
});
