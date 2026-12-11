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
