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

export async function searchEvents(
  filters: import("./event.schema.js").SearchEventInput
) {
  return prisma.event.findMany({
    where: {
      dateTime: {
        gt: new Date(),
        ...(filters.startDate !== undefined
          ? { gte: filters.startDate }
          : {}),
        ...(filters.endDate !== undefined
          ? { lte: filters.endDate }
          : {}),
      },

      ...(filters.name !== undefined
        ? {
            name: {
              contains: filters.name.replace(/[\\%_]/g, "\\$&"),
              mode: "insensitive" as const,
            },
          }
        : {}),

      ...(filters.venue !== undefined
        ? {
            venue: {
              contains: filters.venue.replace(/[\\%_]/g, "\\$&"),
              mode: "insensitive" as const,
            },
          }
        : {}),

      ...(filters.category !== undefined
        ? {
            category: {
              equals: filters.category,
              mode: "insensitive" as const,
            },
          }
        : {}),

      ticketPrice: {
        ...(filters.minPrice !== undefined
          ? { gte: filters.minPrice }
          : {}),
        ...(filters.maxPrice !== undefined
          ? { lte: filters.maxPrice }
          : {}),
      },
    },

    orderBy: [
      { dateTime: "asc" },
      { id: "asc" },
    ],
  });
}

export async function updateEvent(
  id: string,
  input: CreateEventInput
) {
  return prisma.event.update({
    where: {
      id,
    },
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

export async function deleteEvent(id: string) {
  return prisma.event.delete({
    where: {
      id,
    },
  });
}
