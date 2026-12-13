import { describe, expect, it } from "vitest";

import { validateAddSeats } from "./addSeatsValidation";

const MAX_SEATS = 2147483647;

describe("Add Seats quantity validation", () => {
  it.each([
    ["1", 100, 1, 101],
    ["25", 100, 25, 125],
    ["10", 0, 10, 10],
    ["  15  ", 50, 15, 65],
    ["005", 20, 5, 25],
    ["1000", 500, 1000, 1500],
  ])(
    "accepts quantity %s with %i available seats",
    (quantity, availableSeats, seatCount, projected) => {
      expect(
        validateAddSeats(quantity, availableSeats)
      ).toEqual({
        seatCount,
        projectedAvailableSeats: projected,
        error: null,
      });
    }
  );

  it.each([
    "",
    " ",
    "\t",
  ])("rejects empty quantity %j", (quantity) => {
    const result = validateAddSeats(quantity, 100);

    expect(result.seatCount).toBeNull();
    expect(result.projectedAvailableSeats).toBeNull();
    expect(result.error).toMatch(/required/i);
  });

  it.each([
    "0",
    "000",
    "-1",
    "-10",
    "1.5",
    "2.0",
    ".5",
    "abc",
    "10abc",
    "1e3",
    "1E3",
    "+5",
    "1,000",
    "1 0",
    "Infinity",
    "NaN",
    "0x10",
  ])("rejects invalid quantity %s", (quantity) => {
    const result = validateAddSeats(quantity, 100);

    expect(result.seatCount).toBeNull();
    expect(result.projectedAvailableSeats).toBeNull();
    expect(result.error).toMatch(/positive whole number/i);
  });
});

describe("Add Seats inventory limits", () => {
  it("accepts the maximum quantity for a sold-out event", () => {
    expect(
      validateAddSeats(String(MAX_SEATS), 0)
    ).toEqual({
      seatCount: MAX_SEATS,
      projectedAvailableSeats: MAX_SEATS,
      error: null,
    });
  });

  it("accepts an addition reaching the inventory limit exactly", () => {
    expect(
      validateAddSeats("1", MAX_SEATS - 1)
    ).toEqual({
      seatCount: 1,
      projectedAvailableSeats: MAX_SEATS,
      error: null,
    });
  });

  it.each([
    ["2147483648", 0],
    ["2147483647", 1],
    ["1", MAX_SEATS],
    ["2", MAX_SEATS - 1],
    ["9007199254740992", 0],
    ["9".repeat(400), 0],
  ])(
    "rejects inventory overflow for quantity %s",
    (quantity, availableSeats) => {
      const result = validateAddSeats(
        quantity,
        availableSeats
      );

      expect(result.seatCount).toBeNull();
      expect(result.projectedAvailableSeats).toBeNull();
      expect(result.error).toMatch(/inventory limit/i);
    }
  );

  it.each([
    -1,
    1.5,
    NaN,
    Infinity,
    -Infinity,
    MAX_SEATS + 1,
    Number.MAX_SAFE_INTEGER + 1,
  ])(
    "rejects invalid existing inventory %s",
    (availableSeats) => {
      const result = validateAddSeats(
        "1",
        availableSeats
      );

      expect(result.seatCount).toBeNull();
      expect(result.projectedAvailableSeats).toBeNull();
      expect(result.error).toMatch(/invalid.*inventory/i);
    }
  );

  it("does not return a projected value for invalid input", () => {
    const result = validateAddSeats("invalid", 100);

    expect(result.projectedAvailableSeats).toBeNull();
  });
});
