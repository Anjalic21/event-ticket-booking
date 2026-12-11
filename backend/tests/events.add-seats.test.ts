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
});
