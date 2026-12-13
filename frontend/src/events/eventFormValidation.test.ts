import { describe, expect, it } from "vitest";

import {
  validateEventForm,
  type EventFormValues,
} from "./eventFormValidation";

const validValues: EventFormValues = {
  eventCode: "MUSIC001",
  name: "Summer Music Festival",
  venue: "City Arena",
  category: "Music",
  dateTime: "2040-06-15T18:30",
  ticketPrice: "499.99",
  availableSeats: "100",
};

function validate(
  overrides: Partial<EventFormValues> = {}
) {
  return validateEventForm({
    ...validValues,
    ...overrides,
  });
}

describe("Valid event form payloads", () => {
  it("accepts a complete valid event form", () => {
    const result = validate();

    expect(result.errors).toEqual({});
    expect(result.input).not.toBeNull();
  });

  it("constructs the exact API payload", () => {
    expect(validate().input).toEqual({
      eventCode: "MUSIC001",
      name: "Summer Music Festival",
      venue: "City Arena",
      category: "Music",
      dateTime: new Date(
        2040, 5, 15, 18, 30
      ).toISOString(),
      ticketPrice: 499.99,
      availableSeats: 100,
    });
  });

  it("trims whitespace from text fields", () => {
    const result = validate({
      eventCode: "  MUSIC001  ",
      name: "  Summer Music Festival  ",
      venue: "  City Arena  ",
      category: "  Music  ",
    });

    expect(result.input).toMatchObject({
      eventCode: "MUSIC001",
      name: "Summer Music Festival",
      venue: "City Arena",
      category: "Music",
    });
  });

  it("trims numeric input whitespace", () => {
    expect(
      validate({
        ticketPrice: " 499.99 ",
        availableSeats: " 100 ",
      }).input
    ).toMatchObject({
      ticketPrice: 499.99,
      availableSeats: 100,
    });
  });

  it("accepts a free event", () => {
    expect(
      validate({ ticketPrice: "0" }).input
    ).toMatchObject({
      ticketPrice: 0,
    });
  });

  it("accepts an event with zero seats", () => {
    expect(
      validate({ availableSeats: "0" }).input
    ).toMatchObject({
      availableSeats: 0,
    });
  });

  it("accepts a free event with zero seats", () => {
    const result = validate({
      ticketPrice: "0.00",
      availableSeats: "0",
    });

    expect(result.errors).toEqual({});

    expect(result.input).toMatchObject({
      ticketPrice: 0,
      availableSeats: 0,
    });
  });

  it("accepts the maximum permitted price", () => {
    expect(
      validate({
        ticketPrice: "9999999999.99",
      }).input
    ).toMatchObject({
      ticketPrice: 9999999999.99,
    });
  });

  it("accepts the maximum permitted seat count", () => {
    expect(
      validate({
        availableSeats: "2147483647",
      }).input
    ).toMatchObject({
      availableSeats: 2147483647,
    });
  });
});

describe("Required event form fields", () => {
  const fields: (keyof EventFormValues)[] = [
    "eventCode",
    "name",
    "venue",
    "category",
    "dateTime",
    "ticketPrice",
    "availableSeats",
  ];

  it.each(fields)(
    "rejects an empty %s field",
    (field) => {
      const result = validate({
        [field]: "",
      });

      expect(result.errors[field]).toBeTruthy();
      expect(result.input).toBeNull();
    }
  );

  it.each(fields)(
    "rejects a whitespace-only %s field",
    (field) => {
      const result = validate({
        [field]: "   ",
      });

      expect(result.errors[field]).toBeTruthy();
      expect(result.input).toBeNull();
    }
  );
});

describe("Event text field limits", () => {
  const limits = [
    ["eventCode", 100],
    ["name", 200],
    ["venue", 200],
    ["category", 100],
  ] as const;

  it.each(limits)(
    "accepts %s at its maximum length of %i",
    (field, limit) => {
      const value = "a".repeat(limit);

      const result = validate({
        [field]: value,
      });

      expect(result.errors[field]).toBeUndefined();
      expect(result.input?.[field]).toBe(value);
    }
  );

  it.each(limits)(
    "rejects %s exceeding its limit of %i",
    (field, limit) => {
      const result = validate({
        [field]: "a".repeat(limit + 1),
      });

      expect(result.errors[field]).toBeTruthy();
      expect(result.input).toBeNull();
    }
  );
});

describe("Ticket price validation", () => {
  it.each([
    "-1",
    "12.345",
    "10000000000",
    "abc",
    "NaN",
    "Infinity",
    "1e3",
    "0x10",
    "1,000",
    "+10",
  ])("rejects invalid price %s", (ticketPrice) => {
    const result = validate({ ticketPrice });

    expect(result.errors.ticketPrice).toBeTruthy();
    expect(result.input).toBeNull();
  });

  it.each([
    ["10", 10],
    ["10.5", 10.5],
    ["10.50", 10.5],
    ["0.01", 0.01],
  ])("accepts valid price %s", (raw, expected) => {
    expect(
      validate({ ticketPrice: raw }).input
    ).toMatchObject({
      ticketPrice: expected,
    });
  });
});

describe("Available seat validation", () => {
  it.each([
    "-1",
    "1.5",
    "10.0",
    "2147483648",
    "abc",
    "NaN",
    "Infinity",
    "1e3",
    "0x10",
    "+10",
  ])("rejects invalid seat count %s", (availableSeats) => {
    const result = validate({ availableSeats });

    expect(result.errors.availableSeats).toBeTruthy();
    expect(result.input).toBeNull();
  });

  it.each([
    ["1", 1],
    ["250", 250],
  ])("accepts valid seat count %s", (raw, expected) => {
    expect(
      validate({ availableSeats: raw }).input
    ).toMatchObject({
      availableSeats: expected,
    });
  });
});

describe("Event date and time validation", () => {
  it("converts local date and time to ISO format", () => {
    expect(
      validate({
        dateTime: "2040-12-25T09:15",
      }).input?.dateTime
    ).toBe(
      new Date(2040, 11, 25, 9, 15).toISOString()
    );
  });

  it("accepts a valid leap day", () => {
    expect(
      validate({
        dateTime: "2040-02-29T12:00",
      }).input?.dateTime
    ).toBe(
      new Date(2040, 1, 29, 12, 0).toISOString()
    );
  });

  it.each([
    "not-a-date",
    "2040-02-30T12:00",
    "2041-02-29T12:00",
    "2040-13-01T12:00",
    "2040-06-00T12:00",
    "2040-06-15T25:00",
    "2040-06-15T12:60",
    "2040-06-15",
    "2040-06-15T12:00Z",
    "2040-6-15T12:00",
  ])("rejects invalid local date %s", (dateTime) => {
    const result = validate({ dateTime });

    expect(result.errors.dateTime).toBeTruthy();
    expect(result.input).toBeNull();
  });
});

describe("Event validation result safety", () => {
  it("returns errors for multiple invalid fields", () => {
    const result = validate({
      eventCode: "",
      name: "",
      ticketPrice: "-1",
      availableSeats: "1.5",
    });

    expect(result.errors).toEqual({
      eventCode: expect.any(String),
      name: expect.any(String),
      ticketPrice: expect.any(String),
      availableSeats: expect.any(String),
    });

    expect(result.input).toBeNull();
  });

  it("does not construct a partial invalid payload", () => {
    expect(
      validate({ category: "" }).input
    ).toBeNull();
  });

  it("does not mutate the original form values", () => {
    const values = Object.freeze({
      ...validValues,
      name: "  Summer Music Festival  ",
    });

    validateEventForm(values);

    expect(values.name).toBe(
      "  Summer Music Festival  "
    );
  });
});
