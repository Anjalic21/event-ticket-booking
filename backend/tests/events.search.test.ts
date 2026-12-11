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

describe("GET /api/events/search", () => {
  const prefix = `SEARCH-${randomUUID()}`;
  const email = `search-${randomUUID()}@example.com`;

  const musicCode = `${prefix}-MUSIC`;
  const techCode = `${prefix}-TECH`;
  const sportsCode = `${prefix}-SPORTS`;
  const pastCode = `${prefix}-PAST`;

  const day = 24 * 60 * 60 * 1000;
  const now = Date.now();

  let token: string;

  beforeAll(async () => {
    const user = await prisma.user.create({
      data: {
        name: "Event Search User",
        email,
        passwordHash: "unused-test-placeholder",
      },
    });

    token = generateToken(user.id);

    await prisma.event.createMany({
      data: [
        {
          eventCode: musicCode,
          name: "Summer Music Festival",
          venue: "Delhi Arena",
          category: "Music",
          dateTime: new Date(now + 3 * day),
          ticketPrice: 500,
          availableSeats: 100,
        },
        {
          eventCode: techCode,
          name: "Technology Conference",
          venue: "Mumbai Convention Centre",
          category: "Technology",
          dateTime: new Date(now + 7 * day),
          ticketPrice: 1500,
          availableSeats: 50,
        },
        {
          eventCode: sportsCode,
          name: "Football Championship",
          venue: "Delhi Stadium",
          category: "Sports",
          dateTime: new Date(now + 10 * day),
          ticketPrice: 800,
          availableSeats: 200,
        },
        {
          eventCode: pastCode,
          name: "Past Music Festival",
          venue: "Delhi Arena",
          category: "Music",
          dateTime: new Date(now - day),
          ticketPrice: 300,
          availableSeats: 50,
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
              musicCode,
              techCode,
              sportsCode,
              pastCode,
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

  function searchEvents(
    filters: Record<string, string | number> = {}
  ) {
    return request(app)
      .get("/api/events/search")
      .set("Authorization", `Bearer ${token}`)
      .query(filters);
  }

  function fixtureCodes(
    events: { eventCode: string }[]
  ) {
    return events
      .map((event) => event.eventCode)
      .filter((code) => code.startsWith(prefix))
      .sort();
  }

  it("should search by event name case-insensitively", async () => {
    const response = await searchEvents({
      name: "music festival",
    });

    expect(response.status).toBe(200);
    expect(fixtureCodes(response.body.events))
      .toEqual([musicCode]);
  });

  it("should search by venue", async () => {
    const response = await searchEvents({
      venue: "Delhi",
    });

    expect(response.status).toBe(200);
    expect(fixtureCodes(response.body.events))
      .toEqual([musicCode, sportsCode].sort());
  });

  it("should filter by category", async () => {
    const response = await searchEvents({
      category: "Technology",
    });

    expect(response.status).toBe(200);
    expect(fixtureCodes(response.body.events))
      .toEqual([techCode]);
  });

  it("should filter by minimum ticket price", async () => {
    const response = await searchEvents({
      minPrice: 1000,
    });

    expect(response.status).toBe(200);
    expect(fixtureCodes(response.body.events))
      .toEqual([techCode]);
  });

  it("should filter by maximum ticket price", async () => {
    const response = await searchEvents({
      maxPrice: 800,
    });

    expect(response.status).toBe(200);
    expect(fixtureCodes(response.body.events))
      .toEqual([musicCode, sportsCode].sort());
  });

  it("should filter by date range", async () => {
    const response = await searchEvents({
      startDate: new Date(now + 5 * day).toISOString(),
      endDate: new Date(now + 8 * day).toISOString(),
    });

    expect(response.status).toBe(200);
    expect(fixtureCodes(response.body.events))
      .toEqual([techCode]);
  });

  it("should combine multiple filters", async () => {
    const response = await searchEvents({
      venue: "Delhi",
      category: "Sports",
      minPrice: 600,
      maxPrice: 1000,
    });

    expect(response.status).toBe(200);
    expect(fixtureCodes(response.body.events))
      .toEqual([sportsCode]);
  });

  it("should exclude past events", async () => {
    const response = await searchEvents();

    expect(response.status).toBe(200);
    expect(fixtureCodes(response.body.events))
      .toEqual(
        [musicCode, techCode, sportsCode].sort()
      );
  });

  it("should return an empty array when no events match", async () => {
    const response = await searchEvents({
      name: `nonexistent-${randomUUID()}`,
    });

    expect(response.status).toBe(200);
    expect(response.body.events).toEqual([]);
  });

  it("should reject invalid price filters", async () => {
    const response = await searchEvents({
      minPrice: "invalid-price",
    });

    expect(response.status).toBe(400);
  });

  it("should reject negative price filters", async () => {
    const response = await searchEvents({
      minPrice: -100,
    });

    expect(response.status).toBe(400);
  });

  it("should reject an inverted price range", async () => {
    const response = await searchEvents({
      minPrice: 2000,
      maxPrice: 500,
    });

    expect(response.status).toBe(400);
  });

  it("should reject invalid date filters", async () => {
    const response = await searchEvents({
      startDate: "invalid-date",
    });

    expect(response.status).toBe(400);
  });

  it("should reject an inverted date range", async () => {
    const response = await searchEvents({
      startDate: new Date(now + 10 * day).toISOString(),
      endDate: new Date(now + 2 * day).toISOString(),
    });

    expect(response.status).toBe(400);
  });

  it("should reject unauthenticated searches", async () => {
    const response = await request(app)
      .get("/api/events/search");

    expect(response.status).toBe(401);
  });
});
