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

describe("POST /api/events/:id/add-seats", () => {
  const prefix = randomUUID();

  const adminEmail = `admin-${prefix}@example.com`;
  const userEmail = `user-${prefix}@example.com`;

  let adminToken: string;
  let userToken: string;
  let eventId: string;

  beforeAll(async () => {
    const admin = await prisma.user.create({
      data: {
        name: "Test Admin",
        email: adminEmail,
        passwordHash: "unused-test-placeholder",
        role: "ADMIN",
      },
    });

    const user = await prisma.user.create({
      data: {
        name: "Test User",
        email: userEmail,
        passwordHash: "unused-test-placeholder",
        role: "USER",
      },
    });

    adminToken = generateToken(admin.id);
    userToken = generateToken(user.id);

    const event = await prisma.event.create({
      data: {
        eventCode: prefix,
        name: "Music Festival",
        venue: "Delhi Arena",
        category: "Music",
        dateTime: new Date(
          Date.now() + 7 * 86400000
        ),
        ticketPrice: 500,
        availableSeats: 30,
      },
    });

    eventId = event.id;
  });

  beforeEach(async () => {
    await prisma.event.update({
      where: { id: eventId },
      data: { availableSeats: 30 },
    });
  });

  afterAll(async () => {
    try {
      await prisma.event.deleteMany({
        where: { eventCode: prefix },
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

  function addSeats(
    id: string,
    seatCount: number,
    token = adminToken
  ) {
    return request(app)
      .post(`/api/events/${id}/add-seats`)
      .set("Authorization", `Bearer ${token}`)
      .send({ seatCount });
  }

  function sendAddSeatsPayload(
    id: string,
    payload: Record<string, unknown>,
    token: string | null = adminToken
  ) {
    const req = request(app).post(`/api/events/${id}/add-seats`);

    if (token !== null) {
      req.set("Authorization", `Bearer ${token}`);
    }

    return req.send(payload);
  }

  it("should allow an admin to add seats", async () => {
    const response = await addSeats(eventId, 20);

    expect(response.status).toBe(200);
    expect(response.body.event.id).toBe(eventId);
    expect(
      response.body.event.availableSeats
    ).toBe(50);
  });

  it("should persist the updated seat count", async () => {
    const response = await addSeats(eventId, 10);

    expect(response.status).toBe(200);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    expect(event?.availableSeats).toBe(40);
  });

  it("should reject unauthenticated requests", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .send({ seatCount: 10 });

    expect(response.status).toBe(401);
  });

  it("should reject regular users", async () => {
    const response = await addSeats(
      eventId,
      10,
      userToken
    );

    expect(response.status).toBe(403);
  });

  it("should reject a nonexistent event", async () => {
    const response = await addSeats(
      randomUUID(),
      10
    );

    expect(response.status).toBe(404);
    expect(response.body.message).toBe(
      "Event not found"
    );
  });

  it.each([0, -5, 1.5])(
    "should reject invalid seat count %s",
    async (seatCount) => {
      const response = await addSeats(
        eventId,
        seatCount
      );

      expect(response.status).toBe(400);
    }
  );

  it("should reject a missing seat count", async () => {
    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set(
        "Authorization",
        `Bearer ${adminToken}`
      )
      .send({});

    expect(response.status).toBe(400);
  });

  it("should allow adding seats to a sold-out event", async () => {
    await prisma.event.update({
      where: { id: eventId },
      data: { availableSeats: 0 },
    });

    const response = await addSeats(eventId, 15);

    expect(response.status).toBe(200);
    expect(
      response.body.event.availableSeats
    ).toBe(15);
  });

  it("should preserve both concurrent seat additions", async () => {
    const responses = await Promise.all([
      addSeats(eventId, 10),
      addSeats(eventId, 20),
    ]);

    expect(
      responses.map((response) => response.status)
    ).toEqual([200, 200]);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    expect(event?.availableSeats).toBe(60);
  });

  it("should reject integer overflow without changing inventory", async () => {
    const response = await addSeats(
      eventId,
      2147483647
    );

    expect(response.status).toBe(409);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });

    expect(event?.availableSeats).toBe(30);
  });

  it("should allow an admin to add seats using the seats alias payload", async () => {
    const response = await sendAddSeatsPayload(eventId, {
      seats: 50,
    });

    expect(response.status).toBe(200);
    expect(response.body.event.id).toBe(eventId);
    expect(response.body.event.availableSeats).toBe(80);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });
    expect(event?.availableSeats).toBe(80);
  });

  it("should enforce admin authorization for seats alias payloads", async () => {
    const unauth = await sendAddSeatsPayload(
      eventId,
      { seats: 10 },
      null
    );
    expect(unauth.status).toBe(401);

    const regularUser = await sendAddSeatsPayload(
      eventId,
      { seats: 10 },
      userToken
    );
    expect(regularUser.status).toBe(403);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });
    expect(event?.availableSeats).toBe(30);
  });

  it("should reject integer overflow for seats alias payloads without changing inventory", async () => {
    const response = await sendAddSeatsPayload(eventId, {
      seats: 2147483647,
    });

    expect(response.status).toBe(409);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });
    expect(event?.availableSeats).toBe(30);
  });

  it("should reject payloads containing both seatCount and seats even when values match", async () => {
    const response = await sendAddSeatsPayload(eventId, {
      seatCount: 10,
      seats: 10,
    });

    expect(response.status).toBe(400);

    const event = await prisma.event.findUnique({
      where: { id: eventId },
    });
    expect(event?.availableSeats).toBe(30);
  });

  it.each([
    ["missing quantity", {}],
    ["zero seats", { seats: 0 }],
    ["negative seats", { seats: -5 }],
    ["fractional seats", { seats: 1.5 }],
    ["string seats", { seats: "10" }],
    ["null seats", { seats: null }],
    ["out-of-range seats", { seats: 2147483648 }],
    ["string seatCount", { seatCount: "10" }],
    ["null seatCount", { seatCount: null }],
    ["out-of-range seatCount", { seatCount: 2147483648 }],
    ["unknown extra field with seats", { seats: 10, extra: true }],
    ["unknown extra field with seatCount", { seatCount: 10, extra: true }],
    ["unrecognized quantity field", { tickets: 10 }],
  ])(
    "should reject %s without modifying inventory",
    async (_label, payload) => {
      const response = await sendAddSeatsPayload(eventId, payload);

      expect(response.status).toBe(400);

      const event = await prisma.event.findUnique({
        where: { id: eventId },
      });
      expect(event?.availableSeats).toBe(30);
    }
  );
});
