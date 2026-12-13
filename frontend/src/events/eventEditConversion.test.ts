import {
  describe,
  expect,
  it,
} from "vitest";

import {
  eventToFormValues,
  preserveUnchangedDateTime,
} from "./eventEditConversion";

import {
  validateEventForm,
} from "./eventFormValidation";

import type {
  Event,
  UpdateEventInput,
} from "../types/event";

const event: Event = {
  id: "event-123",
  eventCode: "MUSIC001",
  name: "Summer Music Festival",
  venue: "City Arena",
  category: "Music",
  dateTime: new Date(
    2040, 5, 15, 18, 30, 45, 123
  ).toISOString(),
  ticketPrice: "499.99",
  availableSeats: 100,
  createdAt: "2026-12-13T10:00:00.000Z",
  updatedAt: "2026-12-13T10:00:00.000Z",
};

const input: UpdateEventInput = {
  eventCode: event.eventCode,
  name: "Updated Music Festival",
  venue: event.venue,
  category: event.category,
  dateTime: new Date(
    2040, 5, 15, 18, 30
  ).toISOString(),
  ticketPrice: 499.99,
  availableSeats: 100,
};

describe("Event to form conversion", () => {
  it("converts existing event details into form values", () => {
    expect(eventToFormValues(event)).toEqual({
      eventCode: "MUSIC001",
      name: "Summer Music Festival",
      venue: "City Arena",
      category: "Music",
      dateTime: "2040-06-15T18:30",
      ticketPrice: "499.99",
      availableSeats: "100",
    });
  });

  it("converts the timestamp to local date and time", () => {
    const source = {
      ...event,
      dateTime: new Date(
        2040, 0, 2, 3, 4
      ).toISOString(),
    };

    expect(
      eventToFormValues(source).dateTime
    ).toBe("2040-01-02T03:04");
  });

  it("handles local midnight", () => {
    const source = {
      ...event,
      dateTime: new Date(
        2040, 0, 1, 0, 0
      ).toISOString(),
    };

    expect(
      eventToFormValues(source).dateTime
    ).toBe("2040-01-01T00:00");
  });

  it("handles leap day", () => {
    const source = {
      ...event,
      dateTime: new Date(
        2040, 1, 29, 12, 5
      ).toISOString(),
    };

    expect(
      eventToFormValues(source).dateTime
    ).toBe("2040-02-29T12:05");
  });

  it("preserves the ticket price string", () => {
    expect(
      eventToFormValues({
        ...event,
        ticketPrice: "10.50",
      }).ticketPrice
    ).toBe("10.50");
  });

  it("supports free events", () => {
    expect(
      eventToFormValues({
        ...event,
        ticketPrice: "0",
      }).ticketPrice
    ).toBe("0");
  });

  it("supports sold-out events", () => {
    expect(
      eventToFormValues({
        ...event,
        availableSeats: 0,
      }).availableSeats
    ).toBe("0");
  });

  it("supports the maximum available seats", () => {
    expect(
      eventToFormValues({
        ...event,
        availableSeats: 2147483647,
      }).availableSeats
    ).toBe("2147483647");
  });

  it("does not include server-managed fields", () => {
    const values = eventToFormValues(event);

    expect(values).not.toHaveProperty("id");
    expect(values).not.toHaveProperty("createdAt");
    expect(values).not.toHaveProperty("updatedAt");
  });

  it("rejects invalid event timestamps", () => {
    expect(() =>
      eventToFormValues({
        ...event,
        dateTime: "not-a-date",
      })
    ).toThrow(/invalid.*date/i);
  });

  it("rejects an empty event timestamp", () => {
    expect(() =>
      eventToFormValues({
        ...event,
        dateTime: "",
      })
    ).toThrow(/invalid.*date/i);
  });

  it("does not mutate the source event", () => {
    const frozen = Object.freeze({
      ...event,
    });

    const values = eventToFormValues(frozen);

    values.name = "Changed locally";

    expect(frozen.name).toBe(
      "Summer Music Festival"
    );
  });

  it("produces values accepted by the existing validator", () => {
    const result = validateEventForm(
      eventToFormValues(event)
    );

    expect(result.errors).toEqual({});
    expect(result.input).not.toBeNull();

    expect(result.input).toEqual({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      dateTime: input.dateTime,
      ticketPrice: 499.99,
      availableSeats: 100,
    });
  });
});

describe("Unchanged event timestamp preservation", () => {
  it("preserves original seconds and milliseconds", () => {
    const result = preserveUnchangedDateTime(
      event,
      input
    );

    expect(result.dateTime).toBe(
      event.dateTime
    );
  });

  it("preserves other updated event fields", () => {
    const result = preserveUnchangedDateTime(
      event,
      input
    );

    expect(result).toEqual({
      ...input,
      dateTime: event.dateTime,
    });
  });

  it("accepts a changed event minute", () => {
    const changed = {
      ...input,
      dateTime: new Date(
        2040, 5, 15, 18, 31
      ).toISOString(),
    };

    expect(
      preserveUnchangedDateTime(event, changed)
    ).toEqual(changed);
  });

  it("accepts a changed event date", () => {
    const changed = {
      ...input,
      dateTime: new Date(
        2040, 5, 16, 18, 30
      ).toISOString(),
    };

    expect(
      preserveUnchangedDateTime(event, changed)
    ).toEqual(changed);
  });

  it("accepts a changed event hour", () => {
    const changed = {
      ...input,
      dateTime: new Date(
        2040, 5, 15, 19, 30
      ).toISOString(),
    };

    expect(
      preserveUnchangedDateTime(event, changed)
    ).toEqual(changed);
  });

  it("does not mutate the submitted input", () => {
    const frozen = Object.freeze({
      ...input,
    });

    preserveUnchangedDateTime(event, frozen);

    expect(frozen.dateTime).toBe(
      input.dateTime
    );
  });

  it("preserves timestamp precision through form validation", () => {
    const values = eventToFormValues(event);

    values.name = "Updated Music Festival";

    const validation = validateEventForm(values);

    expect(validation.input).not.toBeNull();

    if (!validation.input) {
      throw new Error(
        "Expected valid event input."
      );
    }

    const result = preserveUnchangedDateTime(
      event,
      validation.input
    );

    expect(result.name).toBe(
      "Updated Music Festival"
    );

    expect(result.dateTime).toBe(
      event.dateTime
    );
  });
});
