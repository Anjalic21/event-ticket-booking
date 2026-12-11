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

export class BookingError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "BookingError";
  }
}

export async function bookEvent(
  eventId: string,
  userId: string,
  ticketCount: number
) {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.event.updateMany({
      where: {
        id: eventId,
        dateTime: {
          gt: new Date(),
        },
        availableSeats: {
          gte: ticketCount,
        },
      },
      data: {
        availableSeats: {
          decrement: ticketCount,
        },
      },
    });

    if (updated.count === 0) {
      const event = await tx.event.findUnique({
        where: {
          id: eventId,
        },
      });

      if (!event) {
        throw new BookingError(
          404,
          "Event not found"
        );
      }

      if (event.dateTime <= new Date()) {
        throw new BookingError(
          409,
          "Cannot book an event that has already started"
        );
      }

      throw new BookingError(
        409,
        "Insufficient available seats"
      );
    }

    const event = await tx.event.findUniqueOrThrow({
      where: {
        id: eventId,
      },
    });

    if (event.dateTime <= new Date()) {
      throw new BookingError(
        409,
        "Cannot book an event that has already started"
      );
    }

    const totalPrice = event.ticketPrice.mul(
      ticketCount
    );

    if (
      totalPrice.gt(
        new Prisma.Decimal("9999999999.99")
      )
    ) {
      throw new BookingError(
        400,
        "Booking total exceeds the supported price limit"
      );
    }

    return tx.booking.create({
      data: {
        userId,
        eventId,
        ticketCount,
        totalPrice,
        status: "CONFIRMED",
      },
    });
  }, {
    isolationLevel:
      Prisma.TransactionIsolationLevel.ReadCommitted,
  });
}

export class SeatAdditionError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "SeatAdditionError";
  }
}

export async function addSeats(
  eventId: string,
  seatCount: number
) {
  const MAX_SEATS = 2147483647;

  return prisma.$transaction(async (tx) => {
    const updated = await tx.event.updateMany({
      where: {
        id: eventId,
        availableSeats: {
          lte: MAX_SEATS - seatCount,
        },
      },
      data: {
        availableSeats: {
          increment: seatCount,
        },
      },
    });

    if (updated.count === 0) {
      const event = await tx.event.findUnique({
        where: {
          id: eventId,
        },
      });

      if (!event) {
        throw new SeatAdditionError(
          404,
          "Event not found"
        );
      }

      throw new SeatAdditionError(
        409,
        "Adding seats would exceed the supported inventory limit"
      );
    }

    return tx.event.findUniqueOrThrow({
      where: {
        id: eventId,
      },
    });
  }, {
    isolationLevel:
      Prisma.TransactionIsolationLevel.ReadCommitted,
  });
}
