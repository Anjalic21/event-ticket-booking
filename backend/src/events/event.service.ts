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

export class EventUpdateError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "EventUpdateError";
  }
}

async function lockEvent(
  tx: Prisma.TransactionClient,
  eventId: string
) {
  const rows = await tx.$queryRaw<
    { id: string; availableSeats: number }[]
  >`
    SELECT "id", "availableSeats"
    FROM "Event"
    WHERE "id" = ${eventId}
    FOR UPDATE
  `;

  return rows[0] ?? null;
}

export async function updateEvent(
  id: string,
  input: CreateEventInput
) {
  return prisma.$transaction(async (tx) => {
    const event = await lockEvent(tx, id);

    if (!event) {
      throw new EventUpdateError(
        404,
        "Event not found"
      );
    }

    if (input.availableSeats !== event.availableSeats) {
      const booking = await tx.booking.findFirst({
        where: { eventId: id },
        select: { id: true },
      });

      if (booking) {
        throw new EventUpdateError(
          409,
          "Cannot directly change inventory after bookings exist. Use the add-seats endpoint to increase inventory."
        );
      }
    }

    return tx.event.update({
      where: { id },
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
  }, {
    isolationLevel:
      Prisma.TransactionIsolationLevel.ReadCommitted,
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
    const event = await lockEvent(tx, eventId);

    if (!event) {
      throw new SeatAdditionError(
        404,
        "Event not found"
      );
    }

    const confirmedBookings = await tx.booking.aggregate({
      where: {
        eventId,
        status: "CONFIRMED",
      },
      _sum: {
        ticketCount: true,
      },
    });

    const confirmedTickets =
      confirmedBookings._sum.ticketCount ?? 0;

    const totalCapacity =
      event.availableSeats + confirmedTickets;

    if (totalCapacity + seatCount > MAX_SEATS) {
      throw new SeatAdditionError(
        409,
        "Adding seats would exceed the supported inventory limit"
      );
    }

    return tx.event.update({
      where: { id: eventId },
      data: {
        availableSeats: {
          increment: seatCount,
        },
      },
    });
  }, {
    isolationLevel:
      Prisma.TransactionIsolationLevel.ReadCommitted,
  });
}
