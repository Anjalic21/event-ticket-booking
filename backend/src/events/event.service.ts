import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import type { CreateEventInput } from "./event.schema.js";

export async function createEvent(input: CreateEventInput) {
  return prisma.event.create({
    data: {
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: new Date(input.dateTime),
      ticketPrice: new Prisma.Decimal(input.ticketPrice),
      availableSeats: input.availableSeats,
    },
  });
}

export async function listUpcomingEvents() {
  return prisma.event.findMany({
    where: {
      dateTime: {
        gt: new Date(),
      },
    },
    orderBy: [
      { dateTime: "asc" },
      { id: "asc" },
    ],
  });
}
