import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { generateToken } from "../src/auth/jwt.js";

describe("GET /api/bookings/me", () => {
  const prefix = `BOOKINGS-${randomUUID()}`;

  const emails = [
    `${prefix}-user@example.com`,
    `${prefix}-other@example.com`,
    `${prefix}-empty@example.com`,
  ];

  let userId: string;
  let otherUserId: string;
  let userToken: string;
  let otherToken: string;
  let emptyToken: string;

  let eventId: string;
  let confirmedId: string;
  let cancelledId: string;
  let otherBookingId: string;

  beforeAll(async () => {
    const users = await Promise.all(
      emails.map((email) =>
        prisma.user.create({
          data: {
            name: "Booking Test User",
            email,
            passwordHash: "test-placeholder",
          },
        })
      )
    );

    userId = users[0].id;
    otherUserId = users[1].id;

    userToken = generateToken(userId);
    otherToken = generateToken(otherUserId);
    emptyToken = generateToken(users[2].id);

    const event = await prisma.event.create({
      data: {
        eventCode: prefix,
        name: "Booking History Festival",
        venue: "Delhi Arena",
        category: "Music",
        dateTime: new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000
        ),
        ticketPrice: 500,
        availableSeats: 95,
      },
    });

    eventId = event.id;

    const confirmed = await prisma.booking.create({
      data: {
        userId,
        eventId,
        ticketCount: 2,
        totalPrice: 1000,
        status: "CONFIRMED",
        bookedAt: new Date(Date.now() - 60000),
      },
    });

    confirmedId = confirmed.id;

    const cancelled = await prisma.booking.create({
      data: {
        userId,
        eventId,
        ticketCount: 1,
        totalPrice: 500,
        status: "CANCELLED",
        bookedAt: new Date(),
      },
    });

    cancelledId = cancelled.id;

    const otherBooking = await prisma.booking.create({
      data: {
        userId: otherUserId,
        eventId,
        ticketCount: 3,
        totalPrice: 1500,
        status: "CONFIRMED",
      },
    });

    otherBookingId = otherBooking.id;
  });

  afterAll(async () => {
    await prisma.booking.deleteMany({
      where: {
        event: {
          eventCode: prefix,
        },
      },
    });

    await prisma.event.deleteMany({
      where: {
        eventCode: prefix,
      },
    });

    await prisma.user.deleteMany({
      where: {
        email: { in: emails },
      },
    });

    await prisma.$disconnect();
  });

  function getBookings(token: string) {
    return request(app)
      .get("/api/bookings/me")
      .set("Authorization", `Bearer ${token}`);
  }

  it("should return the authenticated user's bookings", async () => {
    const response = await getBookings(userToken);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(2);

    expect(
      response.body.bookings.map(
        (booking: { id: string }) => booking.id
      )
    ).toEqual(
      expect.arrayContaining([
        confirmedId,
        cancelledId,
      ])
    );
  });

  it("should not expose another user's bookings", async () => {
    const response = await getBookings(userToken);

    expect(response.status).toBe(200);

    expect(
      response.body.bookings.map(
        (booking: { id: string }) => booking.id
      )
    ).not.toContain(otherBookingId);
  });

  it("should return only the other user's own bookings", async () => {
    const response = await getBookings(otherToken);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0].id).toBe(
      otherBookingId
    );
  });

  it("should include associated event details", async () => {
    const response = await getBookings(userToken);

    expect(response.status).toBe(200);

    expect(response.body.bookings[0].event).toMatchObject({
      id: eventId,
      eventCode: prefix,
      name: "Booking History Festival",
      venue: "Delhi Arena",
      category: "Music",
    });

    expect(
      response.body.bookings[0].event.dateTime
    ).toBeDefined();
  });

  it("should include booking details and total price", async () => {
    const response = await getBookings(userToken);

    expect(response.status).toBe(200);

    const booking = response.body.bookings.find(
      (item: { id: string }) => item.id === confirmedId
    );

    expect(booking).toMatchObject({
      id: confirmedId,
      userId,
      eventId,
      ticketCount: 2,
      status: "CONFIRMED",
    });

    expect(Number(booking.totalPrice)).toBe(1000);
    expect(booking.bookedAt).toBeDefined();
  });

  it("should include confirmed and cancelled bookings", async () => {
    const response = await getBookings(userToken);

    expect(response.status).toBe(200);

    expect(
      response.body.bookings.map(
        (booking: { status: string }) => booking.status
      )
    ).toEqual(
      expect.arrayContaining([
        "CONFIRMED",
        "CANCELLED",
      ])
    );
  });

  it("should return bookings newest first", async () => {
    const response = await getBookings(userToken);

    expect(response.status).toBe(200);

    expect(
      response.body.bookings.map(
        (booking: { id: string }) => booking.id
      )
    ).toEqual([
      cancelledId,
      confirmedId,
    ]);
  });

  it("should return an empty array for a user without bookings", async () => {
    const response = await getBookings(emptyToken);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toEqual([]);
  });

  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .get("/api/bookings/me");

    expect(response.status).toBe(401);
  });

  it("should reject invalid authentication tokens", async () => {
    const response = await getBookings("invalid-token");

    expect(response.status).toBe(401);
  });
});
