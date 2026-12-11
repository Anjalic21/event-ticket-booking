import { z } from "zod";
import { Prisma } from "@prisma/client";

export const createEventSchema = z.strictObject({
  eventCode: z.string().trim().min(1).max(100),

  name: z.string().trim().min(1).max(200),

  venue: z.string().trim().min(1).max(200),

  category: z.string().trim().min(1).max(100),

  dateTime: z.string().datetime({ offset: true }),

  ticketPrice: z.number()
    .min(0)
    .max(9999999999.99)
    .refine(
      (price) => new Prisma.Decimal(price).decimalPlaces() <= 2,
      "Ticket price must have at most two decimal places"
    ),

  availableSeats: z.number()
    .int()
    .min(0)
    .max(2147483647),
});

export type CreateEventInput = z.infer<
  typeof createEventSchema
>;
