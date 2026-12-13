import type {
  Event,
  UpdateEventInput,
} from "../types/event";

import type {
  EventFormValues,
} from "./eventFormValidation";

function pad(
  value: number,
  length = 2
): string {
  return String(value).padStart(length, "0");
}

function toLocalDateTime(
  timestamp: string
): string {
  if (
    typeof timestamp !== "string" ||
    timestamp.trim().length === 0
  ) {
    throw new Error("Invalid event date and time.");
  }

  const date = new Date(timestamp);

  if (!Number.isFinite(date.getTime())) {
    throw new Error("Invalid event date and time.");
  }

  const year = date.getFullYear();

  if (year < 1 || year > 9999) {
    throw new Error("Invalid event date and time.");
  }

  const localDate = [
    pad(year, 4),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-");

  const localTime = [
    pad(date.getHours()),
    pad(date.getMinutes()),
  ].join(":");

  return `${localDate}T${localTime}`;
}

export function eventToFormValues(
  event: Event
): EventFormValues {
  return {
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    dateTime: toLocalDateTime(event.dateTime),
    ticketPrice: event.ticketPrice,
    availableSeats: String(event.availableSeats),
  };
}

export function preserveUnchangedDateTime(
  event: Event,
  input: UpdateEventInput
): UpdateEventInput {
  const originalLocalDateTime =
    toLocalDateTime(event.dateTime);

  const submittedLocalDateTime =
    toLocalDateTime(input.dateTime);

  if (
    originalLocalDateTime ===
    submittedLocalDateTime
  ) {
    return {
      ...input,
      dateTime: event.dateTime,
    };
  }

  return {
    ...input,
  };
}
