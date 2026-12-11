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

describe("Event inventory consistency", () => {
  const prefix = randomUUID();
  const adminEmail = `inventory-admin-${prefix}@example.com`;
  const userEmail = `inventory-user-${prefix}@example.com`;
  const MAX_SEATS = 2147483647;

  const eventDetails = {
    eventCode: `INVENTORY-${prefix}`,
    name: "Inventory Test Event",
    venue: "Delhi Arena",
    category: "Music",
    dateTime: new Date(
      Date.now() + 7 * 86400000
    ).toISOString(),
    ticketPrice: 500,
    availableSeats: 100,
  };

  let adminToken: string;
  let userToken: string;
  let userId: string;
  let eventId: string;

  beforeAll(async () => {
    const admin = await prisma.user.create({
      data: {
        name: "Inventory Admin",
        email: adminEmail,
        passwordHash: "test-placeholder",
        role: "ADMIN",
      },
    });

    const user = await prisma.user.create({
      data: {
        name: "Inventory Customer",
        email: userEmail,
        passwordHash: "test-placeholder",
      },
    });

    adminToken = generateToken(admin.id);
    userToken = generateToken(user.id);
    userId = user.id;

    const event = await prisma.event.create({
      data: eventDetails,
    });

    eventId = event.id;
  });

  beforeEach(async () => {
    await prisma.booking.deleteMany({
      where: { eventId },
    });

    await prisma.event.update({
      where: { id: eventId },
      data: eventDetails,
    });
  });

  afterAll(async () => {
    try {
      await prisma.booking.deleteMany({
        where: {
          event: {
            eventCode: eventDetails.eventCode,
          },
        },
      });

      await prisma.event.deleteMany({
        where: {
          eventCode: eventDetails.eventCode,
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

  function bookTickets(ticketCount: number) {
    return request(app)
      .post(`/api/events/${eventId}/book`)
      .set("Authorization", `Bearer ${userToken}`)
      .send({ ticketCount });
  }

  function updateEvent(availableSeats: number) {
    return request(app)
      .put(`/api/events/${eventId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        ...eventDetails,
        name: "Updated Inventory Event",
        availableSeats,
      });
  }

  function addSeats(seatCount: number) {
    return request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ seatCount });
  }

  async function getEvent() {
    return prisma.event.findUniqueOrThrow({
      where: { id: eventId },
    });
  }

  it("should allow inventory changes before any bookings exist", async () => {
    const response = await updateEvent(150);

    expect(response.status).toBe(200);
    expect((await getEvent()).availableSeats).toBe(150);
  });

  it("should reject a stale admin update after tickets are booked", async () => {
    const booking = await bookTickets(5);

    expect(booking.status).toBe(201);

    const response = await updateEvent(100);

    expect(response.status).toBe(409);

    const event = await getEvent();

    expect(event.availableSeats).toBe(95);
    expect(event.name).toBe(eventDetails.name);
  });

  it("should reject direct inventory reductions after booking", async () => {
    const booking = await bookTickets(5);

    expect(booking.status).toBe(201);

    const response = await updateEvent(50);

    expect(response.status).toBe(409);
    expect((await getEvent()).availableSeats).toBe(95);
  });

  it("should allow editing event details without changing inventory", async () => {
    const booking = await bookTickets(5);

    expect(booking.status).toBe(201);

    const response = await updateEvent(95);

    expect(response.status).toBe(200);

    const event = await getEvent();

    expect(event.name).toBe("Updated Inventory Event");
    expect(event.availableSeats).toBe(95);
  });

  it("should protect inventory when cancelled booking history exists", async () => {
    const booking = await bookTickets(5);

    expect(booking.status).toBe(201);

    const cancellation = await request(app)
      .post(`/api/bookings/${booking.body.booking.id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(cancellation.status).toBe(200);

    const response = await updateEvent(150);

    expect(response.status).toBe(409);
    expect((await getEvent()).availableSeats).toBe(100);
  });

  it("should allow normal seat additions after booking", async () => {
    const booking = await bookTickets(5);

    expect(booking.status).toBe(201);

    const response = await addSeats(20);

    expect(response.status).toBe(200);
    expect((await getEvent()).availableSeats).toBe(115);
  });

  it("should reserve sufficient inventory capacity for cancellations", async () => {
    const booking = await bookTickets(5);

    expect(booking.status).toBe(201);

    const response = await addSeats(MAX_SEATS - 95);

    expect(response.status).toBe(409);
    expect((await getEvent()).availableSeats).toBe(95);
  });

  it("should allow total capacity to reach the supported limit", async () => {
    const booking = await bookTickets(5);

    expect(booking.status).toBe(201);

    const addition = await addSeats(MAX_SEATS - 100);

    expect(addition.status).toBe(200);

    expect((await getEvent()).availableSeats)
      .toBe(MAX_SEATS - 5);

    const cancellation = await request(app)
      .post(`/api/bookings/${booking.body.booking.id}/cancel`)
      .set("Authorization", `Bearer ${userToken}`);

    expect(cancellation.status).toBe(200);
    expect((await getEvent()).availableSeats).toBe(MAX_SEATS);
  });

  it("should exclude cancelled tickets from occupied capacity", async () => {
    await prisma.booking.create({
      data: {
        userId,
        eventId,
        ticketCount: 5,
        totalPrice: 2500,
        status: "CANCELLED",
      },
    });

    const response = await addSeats(MAX_SEATS - 100);

    expect(response.status).toBe(200);
    expect((await getEvent()).availableSeats).toBe(MAX_SEATS);
  });

  it("should protect inventory during concurrent booking and admin updates", async () => {
    const [booking, update] = await Promise.all([
      bookTickets(5),
      updateEvent(100),
    ]);

    expect(booking.status).toBe(201);
    expect([200, 409]).toContain(update.status);

    expect((await getEvent()).availableSeats).toBe(95);
  });

  it("should prevent concurrent seat additions from exceeding total capacity", async () => {
    const booking = await bookTickets(5);

    expect(booking.status).toBe(201);

    await addSeats(MAX_SEATS - 110);

    const responses = await Promise.all([
      addSeats(6),
      addSeats(6),
    ]);

    const statuses = responses
      .map((response) => response.status)
      .sort((a, b) => a - b);

    expect(statuses).toEqual([200, 409]);

    expect((await getEvent()).availableSeats)
      .toBe(MAX_SEATS - 9);
  });
});
