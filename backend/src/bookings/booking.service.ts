import { prisma } from "../lib/prisma.js";

export async function listUserBookings(userId: string) {
  return prisma.booking.findMany({
    where: {
      userId,
    },
    select: {
      id: true,
      userId: true,
      eventId: true,
      ticketCount: true,
      totalPrice: true,
      bookedAt: true,
      status: true,
      event: {
        select: {
          id: true,
          eventCode: true,
          name: true,
          venue: true,
          category: true,
          dateTime: true,
        },
      },
    },
    orderBy: [
      { bookedAt: "desc" },
      { id: "asc" },
    ],
  });
}

export class BookingCancellationError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "BookingCancellationError";
  }
}

const MAX_AVAILABLE_SEATS = 2147483647;

export async function cancelUserBooking(
  bookingId: string,
  userId: string
) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new BookingCancellationError(
        404,
        "Booking not found"
      );
    }

    if (booking.userId !== userId) {
      throw new BookingCancellationError(
        403,
        "You can only cancel your own bookings"
      );
    }

    if (booking.status === "CANCELLED") {
      throw new BookingCancellationError(
        409,
        "Booking is already cancelled"
      );
    }

    const cancellation = await tx.booking.updateMany({
      where: {
        id: bookingId,
        userId,
        status: "CONFIRMED",
      },
      data: {
        status: "CANCELLED",
      },
    });

    if (cancellation.count !== 1) {
      throw new BookingCancellationError(
        409,
        "Booking is already cancelled"
      );
    }

    const restoration = await tx.event.updateMany({
      where: {
        id: booking.eventId,
        dateTime: {
          gt: new Date(),
        },
        availableSeats: {
          lte: MAX_AVAILABLE_SEATS - booking.ticketCount,
        },
      },
      data: {
        availableSeats: {
          increment: booking.ticketCount,
        },
      },
    });

    const event = await tx.event.findUniqueOrThrow({
      where: { id: booking.eventId },
    });

    if (event.dateTime.getTime() <= Date.now()) {
      throw new BookingCancellationError(
        409,
        "Cannot cancel a booking after the event starts"
      );
    }

    if (restoration.count !== 1) {
      throw new BookingCancellationError(
        409,
        "Restoring seats would exceed the inventory limit"
      );
    }

    return tx.booking.findUniqueOrThrow({
      where: { id: bookingId },
    });
  });
}
