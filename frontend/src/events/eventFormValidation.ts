import type { CreateEventInput } from "../types/event";

export interface EventFormValues {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  availableSeats: string;
}

export type EventFormErrors = Partial<
  Record<keyof EventFormValues, string>
>;

export interface EventFormValidationResult {
  errors: EventFormErrors;
  input: CreateEventInput | null;
}

const MAX_TICKET_PRICE = 9999999999.99;
const MAX_AVAILABLE_SEATS = 2147483647;

const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;
const SEAT_PATTERN = /^\d+$/;

const LOCAL_DATE_TIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

function validateRequiredText(
  value: string,
  label: string,
  maxLength: number
): string | undefined {
  if (!value) {
    return `${label} is required.`;
  }

  if (value.length > maxLength) {
    return `${label} must not exceed ${maxLength} characters.`;
  }

  return undefined;
}

function validateTicketPrice(
  value: string
): string | undefined {
  if (!value) {
    return "Ticket price is required.";
  }

  if (!PRICE_PATTERN.test(value)) {
    return "Enter a non-negative price with at most two decimal places.";
  }

  const price = Number(value);

  if (
    !Number.isFinite(price) ||
    price > MAX_TICKET_PRICE
  ) {
    return `Ticket price must not exceed ${MAX_TICKET_PRICE}.`;
  }

  return undefined;
}

function validateAvailableSeats(
  value: string
): string | undefined {
  if (!value) {
    return "Available seats is required.";
  }

  if (!SEAT_PATTERN.test(value)) {
    return "Available seats must be a non-negative whole number.";
  }

  const seats = Number(value);

  if (
    !Number.isSafeInteger(seats) ||
    seats > MAX_AVAILABLE_SEATS
  ) {
    return `Available seats must not exceed ${MAX_AVAILABLE_SEATS}.`;
  }

  return undefined;
}

function parseLocalDateTime(
  value: string
): string | null {
  const match = LOCAL_DATE_TIME_PATTERN.exec(value);

  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);

  if (
    year < 1 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59
  ) {
    return null;
  }

  const date = new Date(0);

  date.setFullYear(year, month - 1, day);
  date.setHours(hour, minute, 0, 0);

  if (
    !Number.isFinite(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return null;
  }

  return date.toISOString();
}

export function validateEventForm(
  values: EventFormValues
): EventFormValidationResult {
  const errors: EventFormErrors = {};

  const eventCode = values.eventCode.trim();
  const name = values.name.trim();
  const venue = values.venue.trim();
  const category = values.category.trim();
  const dateTime = values.dateTime.trim();
  const ticketPrice = values.ticketPrice.trim();
  const availableSeats = values.availableSeats.trim();

  const textFields = [
    {
      field: "eventCode",
      value: eventCode,
      label: "Event code",
      maxLength: 100,
    },
    {
      field: "name",
      value: name,
      label: "Event name",
      maxLength: 200,
    },
    {
      field: "venue",
      value: venue,
      label: "Venue",
      maxLength: 200,
    },
    {
      field: "category",
      value: category,
      label: "Category",
      maxLength: 100,
    },
  ] as const;

  for (const field of textFields) {
    const error = validateRequiredText(
      field.value,
      field.label,
      field.maxLength
    );

    if (error) {
      errors[field.field] = error;
    }
  }

  const isoDateTime = parseLocalDateTime(dateTime);

  if (!dateTime) {
    errors.dateTime = "Event date and time is required.";
  } else if (!isoDateTime) {
    errors.dateTime = "Enter a valid event date and time.";
  }

  const priceError = validateTicketPrice(ticketPrice);

  if (priceError) {
    errors.ticketPrice = priceError;
  }

  const seatsError = validateAvailableSeats(availableSeats);

  if (seatsError) {
    errors.availableSeats = seatsError;
  }

  if (
    Object.keys(errors).length > 0 ||
    isoDateTime === null
  ) {
    return {
      errors,
      input: null,
    };
  }

  return {
    errors: {},
    input: {
      eventCode,
      name,
      venue,
      category,
      dateTime: isoDateTime,
      ticketPrice: Number(ticketPrice),
      availableSeats: Number(availableSeats),
    },
  };
}
