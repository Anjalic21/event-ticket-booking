import { randomUUID } from "node:crypto";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { generateToken } from "../src/auth/jwt.js";

describe("POST /api/bookings/:id/cancel", () => {
  const prefix = randomUUID();
  const userEmail = `cancel-user-${prefix}@example.com`;
  const otherEmail = `cancel-other-${prefix}@example.com`;
  const eventCode = `CANCEL-${prefix}`;

  let userId: string;
  let userToken: string;
  let otherToken: string;
  let eventId: string;
  let bookingId: string;

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: "Booking Owner",
        email: userEmail,
        passwordHash: "test-password-hash",
      },
    });

    const otherUser = await prisma.user.create({
      data: {
        name: "Other User",
        email: otherEmail,
        passwordHash: "test-password-hash",
      },
    });

    userId = user.id;
    userToken = generateToken(user.id);
    otherToken = generateToken(otherUser.id);

    const event = await prisma.event.create({
      data: {
        eventCode,
        name: "Cancellation Test Event",
        venue: "Delhi Arena",
        category: "Music",
        dateTime: new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000
        ),
        ticketPrice: 500,
        availableSeats: 97,
      },
    });

    eventId = event.id;
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany({
      where: { eventId },
    });

    await prisma.event.update({
      where: { id: eventId },
      data: {
        availableSeats: 97,
        dateTime: new Date(
          Date.now() + 7 * 24 * 60 * 60 * 1000
        ),
      },
    });

    const booking = await prisma.booking.create({
      data: {
        userId,
        eventId,
        ticketCount: 3,
        totalPrice: 1500,
        status: "CONFIRMED",
      },
    });

    bookingId = booking.id;
  });

  afterAll(async () => {
    await prisma.booking.deleteMany({
      where: {
        event: { eventCode },
      },
    });

    await prisma.event.deleteMany({
      where: { eventCode },
    });

    await prisma.user.deleteMany({
      where: {
        email: {
          in: [userEmail, otherEmail],
        },
      },
    });

    await prisma.$disconnect();
  });

  function cancelBooking(
    id: string,
    token: string = userToken
  ) {
    return request(app)
      .post(`/api/bookings/${id}/cancel`)
      .set("Authorization", `Bearer ${token}`);
  }

  async function expectBookingUnchanged(
    expectedSeats = 97,
    expectedStatus = "CONFIRMED"
  ) {
    const booking = await prisma.booking.findUniqueOrThrow({
      where: { id: bookingId },
    });

    const event = await prisma.event.findUniqueOrThrow({
      where: { id: eventId },
    });

    expect(booking.status).toBe(expectedStatus);
    expect(event.availableSeats).toBe(expectedSeats);
  }

  it("should allow the owner to cancel a booking", async () => {
    const response = await cancelBooking(bookingId);

    expect(response.status).toBe(200);
    expect(response.body.booking).toMatchObject({
      id: bookingId,
      userId,
      eventId,
      ticketCount: 3,
      status: "CANCELLED",
    });
  });

  it("should persist the cancelled booking status", async () => {
    const response = await cancelBooking(bookingId);

    expect(response.status).toBe(200);

    const booking = await prisma.booking.findUniqueOrThrow({
      where: { id: bookingId },
    });

    expect(booking.status).toBe("CANCELLED");
  });

  it("should restore the booked seats", async () => {
    const response = await cancelBooking(bookingId);

    expect(response.status).toBe(200);

    await expectBookingUnchanged(100, "CANCELLED");
  });

  it("should preserve the original booking price and ticket count", async () => {
    const response = await cancelBooking(bookingId);

    expect(response.status).toBe(200);

    const booking = await prisma.booking.findUniqueOrThrow({
      where: { id: bookingId },
    });

    expect(booking.ticketCount).toBe(3);
    expect(Number(booking.totalPrice)).toBe(1500);
    expect(booking.status).toBe("CANCELLED");
  });

  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`);

    expect(response.status).toBe(401);

    await expectBookingUnchanged();
  });

  it("should reject invalid authentication tokens", async () => {
    const response = await cancelBooking(
      bookingId,
      "invalid-token"
    );

    expect(response.status).toBe(401);

    await expectBookingUnchanged();
  });

  it("should reject cancellation by another user", async () => {
    const response = await cancelBooking(
      bookingId,
      otherToken
    );

    expect(response.status).toBe(403);

    await expectBookingUnchanged();
  });

  it("should reject a nonexistent booking", async () => {
    const response = await cancelBooking(randomUUID());

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Booking not found");

    await expectBookingUnchanged();
  });

  it("should reject cancellation after the event starts", async () => {
    await prisma.event.update({
      where: { id: eventId },
      data: {
        dateTime: new Date(Date.now() - 60 * 1000),
      },
    });

    const response = await cancelBooking(bookingId);

    expect(response.status).toBe(409);

    await expectBookingUnchanged();
  });

  it("should reject repeated cancellation without restoring seats twice", async () => {
    const first = await cancelBooking(bookingId);
    const second = await cancelBooking(bookingId);

    expect(first.status).toBe(200);
    expect(second.status).toBe(409);

    await expectBookingUnchanged(100, "CANCELLED");
  });

  it("should prevent concurrent cancellations from restoring seats twice", async () => {
    const responses = await Promise.all([
      cancelBooking(bookingId),
      cancelBooking(bookingId),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([200, 409]);

    await expectBookingUnchanged(100, "CANCELLED");
  });

  it("should reject inventory overflow without cancelling the booking", async () => {
    const maxSeats = 2147483647;

    await prisma.event.update({
      where: { id: eventId },
      data: {
        availableSeats: maxSeats,
      },
    });

    const response = await cancelBooking(bookingId);

    expect(response.status).toBe(409);

    await expectBookingUnchanged(maxSeats);
  });
});
