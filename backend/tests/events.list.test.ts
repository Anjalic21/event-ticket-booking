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

describe("GET /api/events", () => {
  const prefix = `LIST-${randomUUID()}`;
  const email = `listing-${randomUUID()}@example.com`;

  const day = 24 * 60 * 60 * 1000;

  const earlyCode = `${prefix}-EARLY`;
  const lateCode = `${prefix}-LATE`;
  const pastCode = `${prefix}-PAST`;
  const soldOutCode = `${prefix}-SOLDOUT`;

  let token: string;

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: "Event Listing User",
        email,
        passwordHash: "unused-test-placeholder",
      },
    });

    token = generateToken(user.id);

    const now = Date.now();

    const common = {
      venue: "Convention Centre",
      category: "Technology",
      ticketPrice: 499.99,
      availableSeats: 100,
    };

    await prisma.event.createMany({
      data: [
        {
          ...common,
          eventCode: lateCode,
          name: "Later Conference",
          dateTime: new Date(now + 7 * day),
        },
        {
          ...common,
          eventCode: earlyCode,
          name: "Upcoming Conference",
          dateTime: new Date(now + 2 * day),
        },
        {
          ...common,
          eventCode: pastCode,
          name: "Past Conference",
          dateTime: new Date(now - day),
        },
        {
          ...common,
          eventCode: soldOutCode,
          name: "Sold Out Conference",
          dateTime: new Date(now + 4 * day),
          availableSeats: 0,
        },
      ],
    });
  });

  afterAll(async () => {
    try {
      await prisma.event.deleteMany({
        where: {
          eventCode: {
            in: [
              earlyCode,
              lateCode,
              pastCode,
              soldOutCode,
            ],
          },
        },
      });

      await prisma.user.deleteMany({
        where: { email },
      });
    } finally {
      await prisma.$disconnect();
    }
  });

  function getEvents() {
    return request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${token}`);
  }

  it("should return upcoming events", async () => {
    const response = await getEvents();

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.events)).toBe(true);

    expect(response.body.events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          eventCode: earlyCode,
          name: "Upcoming Conference",
        }),
        expect.objectContaining({
          eventCode: lateCode,
        }),
      ])
    );
  });

  it("should exclude past events", async () => {
    const response = await getEvents();

    expect(response.status).toBe(200);

    expect(response.body.events).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          eventCode: pastCode,
        }),
      ])
    );
  });

  it("should include sold-out upcoming events", async () => {
    const response = await getEvents();

    expect(response.status).toBe(200);

    expect(response.body.events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          eventCode: soldOutCode,
          availableSeats: 0,
        }),
      ])
    );
  });

  it("should sort events by date in ascending order", async () => {
    const response = await getEvents();

    expect(response.status).toBe(200);

    const dates = response.body.events.map(
      (event: { dateTime: string }) =>
        new Date(event.dateTime).getTime()
    );

    expect(dates).toEqual(
      [...dates].sort((a, b) => a - b)
    );

    const codes = response.body.events.map(
      (event: { eventCode: string }) => event.eventCode
    );

    expect(codes.indexOf(earlyCode)).toBeGreaterThanOrEqual(0);
    expect(codes.indexOf(lateCode)).toBeGreaterThan(
      codes.indexOf(earlyCode)
    );
  });
});
