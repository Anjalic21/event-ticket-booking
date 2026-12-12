import { describe, expect, it } from "vitest";
import { validateBooking } from "./bookingValidation";

describe("booking validation", () => {
  describe("valid ticket quantities", () => {
    it("accepts one ticket", () => {
      expect(validateBooking("1", 10, "499.99")).toEqual({
        ticketCount: 1,
        totalPrice: "499.99",
        error: null,
      });
    });

    it("accepts multiple tickets", () => {
      expect(validateBooking("3", 10, "499.99")).toEqual({
        ticketCount: 3,
        totalPrice: "1499.97",
        error: null,
      });
    });

    it("accepts the exact available seat count", () => {
      expect(validateBooking("10", 10, "25")).toEqual({
        ticketCount: 10,
        totalPrice: "250.00",
        error: null,
      });
    });

    it("accepts the backend maximum integer quantity", () => {
      expect(
        validateBooking("2147483647", 2147483647, "0")
      ).toEqual({
        ticketCount: 2147483647,
        totalPrice: "0.00",
        error: null,
      });
    });
  });

  describe("invalid ticket quantities", () => {
    it.each([
      "",
      " ",
      "0",
      "-1",
      "1.5",
      "abc",
      "2abc",
      "1e2",
      "NaN",
      "Infinity",
    ])("rejects invalid quantity %j", (quantity) => {
      const result = validateBooking(quantity, 100, "10");

      expect(result.ticketCount).toBeNull();
      expect(result.totalPrice).toBeNull();
      expect(result.error).toBeTruthy();
    });

    it("rejects quantities exceeding available seats", () => {
      const result = validateBooking("11", 10, "25");

      expect(result.ticketCount).toBeNull();
      expect(result.totalPrice).toBeNull();
      expect(result.error).toMatch(/available|seat/i);
    });

    it("rejects booking a sold-out event", () => {
      const result = validateBooking("1", 0, "25");

      expect(result.ticketCount).toBeNull();
      expect(result.totalPrice).toBeNull();
      expect(result.error).toMatch(/available|seat/i);
    });

    it("rejects quantities exceeding the backend integer limit", () => {
      const result = validateBooking(
        "2147483648",
        2147483648,
        "0"
      );

      expect(result.ticketCount).toBeNull();
      expect(result.totalPrice).toBeNull();
      expect(result.error).toBeTruthy();
    });

    it("rejects extremely large quantities", () => {
      const result = validateBooking(
        "999999999999999999999999",
        100,
        "10"
      );

      expect(result.ticketCount).toBeNull();
      expect(result.totalPrice).toBeNull();
      expect(result.error).toBeTruthy();
    });
  });

  describe("accurate decimal pricing", () => {
    it.each([
      ["3", "499.99", "1499.97"],
      ["3", "0.10", "0.30"],
      ["3", "0.29", "0.87"],
      ["7", "19.99", "139.93"],
      ["2", "499", "998.00"],
      ["2", "499.9", "999.80"],
      ["5", "0", "0.00"],
      ["5", "0.00", "0.00"],
      ["1", "9999999999.99", "9999999999.99"],
    ])(
      "calculates %s tickets at %s as %s",
      (quantity, price, expectedTotal) => {
        const result = validateBooking(
          quantity,
          100,
          price
        );

        expect(result.error).toBeNull();
        expect(result.ticketCount).toBe(Number(quantity));
        expect(result.totalPrice).toBe(expectedTotal);
      }
    );

    it("rejects totals exceeding the backend price limit", () => {
      const result = validateBooking(
        "2",
        10,
        "9999999999.99"
      );

      expect(result.ticketCount).toBeNull();
      expect(result.totalPrice).toBeNull();
      expect(result.error).toMatch(/price|total|limit/i);
    });

    it("rejects overflow for very large quantities", () => {
      const result = validateBooking(
        "2147483647",
        2147483647,
        "9999999999.99"
      );

      expect(result.ticketCount).toBeNull();
      expect(result.totalPrice).toBeNull();
      expect(result.error).toBeTruthy();
    });

    it.each([
      "",
      "-10",
      "abc",
      "10.123",
      "Infinity",
      "10000000000.00",
    ])("rejects invalid ticket price %j", (price) => {
      const result = validateBooking("1", 10, price);

      expect(result.ticketCount).toBeNull();
      expect(result.totalPrice).toBeNull();
      expect(result.error).toBeTruthy();
    });
  });
});
