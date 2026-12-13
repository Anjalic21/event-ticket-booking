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

const searchPriceSchema = z.string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/)
  .transform(Number)
  .pipe(z.number().min(0).max(9999999999.99));

const searchDateSchema = z.string()
  .datetime({ offset: true })
  .transform((value) => new Date(value));

export const searchEventSchema = z.strictObject({
  name: z.string().trim().min(1).max(200).optional(),
  venue: z.string().trim().min(1).max(200).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  startDate: searchDateSchema.optional(),
  endDate: searchDateSchema.optional(),
  minPrice: searchPriceSchema.optional(),
  maxPrice: searchPriceSchema.optional(),
}).refine(
  (filters) =>
    filters.minPrice === undefined ||
    filters.maxPrice === undefined ||
    filters.minPrice <= filters.maxPrice,
  {
    message: "Minimum price cannot exceed maximum price",
    path: ["maxPrice"],
  }
).refine(
  (filters) =>
    filters.startDate === undefined ||
    filters.endDate === undefined ||
    filters.startDate <= filters.endDate,
  {
    message: "Start date cannot be after end date",
    path: ["endDate"],
  }
);

export type SearchEventInput = z.infer<
  typeof searchEventSchema
>;

const positiveIntQuantitySchema = z
  .number()
  .int()
  .min(1)
  .max(2147483647);

export const bookEventSchema = z.union([
  z.strictObject({
    ticketCount: positiveIntQuantitySchema,
  }),
  z.strictObject({
    tickets: positiveIntQuantitySchema,
  }).transform(({ tickets }) => ({
    ticketCount: tickets,
  })),
]);

export type BookEventInput = z.infer<
  typeof bookEventSchema
>;

export const addSeatsSchema = z.union([
  z.strictObject({
    seatCount: positiveIntQuantitySchema,
  }),
  z.strictObject({
    seats: positiveIntQuantitySchema,
  }).transform(({ seats }) => ({
    seatCount: seats,
  })),
]);

export type AddSeatsInput = z.infer<
  typeof addSeatsSchema
>;
