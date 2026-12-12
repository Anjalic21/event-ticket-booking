const MAX_TICKET_COUNT = 2_147_483_647;
const MAX_PRICE_MINOR_UNITS = 999_999_999_999n;
const MINOR_UNITS_PER_UNIT = 100n;

const QUANTITY_PATTERN = /^\d+$/;
const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;

export interface BookingValidationResult {
  ticketCount: number | null;
  totalPrice: string | null;
  error: string | null;
}

function invalidBooking(
  error: string
): BookingValidationResult {
  return {
    ticketCount: null,
    totalPrice: null,
    error,
  };
}

function parsePriceToMinorUnits(
  price: string
): bigint | null {
  if (!PRICE_PATTERN.test(price)) {
    return null;
  }

  const [whole, fraction = ""] = price.split(".");

  const minorUnits =
    BigInt(whole) * MINOR_UNITS_PER_UNIT +
    BigInt(fraction.padEnd(2, "0"));

  if (minorUnits > MAX_PRICE_MINOR_UNITS) {
    return null;
  }

  return minorUnits;
}

function formatMinorUnits(
  minorUnits: bigint
): string {
  const whole = minorUnits / MINOR_UNITS_PER_UNIT;

  const fraction = (
    minorUnits % MINOR_UNITS_PER_UNIT
  ).toString().padStart(2, "0");

  return `${whole}.${fraction}`;
}

export function validateBooking(
  quantity: string,
  availableSeats: number,
  ticketPrice: string
): BookingValidationResult {
  const normalizedQuantity = quantity.trim();

  if (!QUANTITY_PATTERN.test(normalizedQuantity)) {
    return invalidBooking(
      "Enter a valid whole number of tickets."
    );
  }

  const ticketCount = Number(normalizedQuantity);

  if (
    !Number.isSafeInteger(ticketCount) ||
    ticketCount < 1 ||
    ticketCount > MAX_TICKET_COUNT
  ) {
    return invalidBooking(
      `Ticket quantity must be between 1 and ${MAX_TICKET_COUNT}.`
    );
  }

  if (
    !Number.isInteger(availableSeats) ||
    availableSeats < 0 ||
    availableSeats > MAX_TICKET_COUNT
  ) {
    return invalidBooking(
      "Invalid available seat count."
    );
  }

  if (availableSeats === 0) {
    return invalidBooking(
      "No seats are available for this event."
    );
  }

  if (ticketCount > availableSeats) {
    return invalidBooking(
      `Only ${availableSeats} seats are available.`
    );
  }

  const priceMinorUnits =
    parsePriceToMinorUnits(ticketPrice);

  if (priceMinorUnits === null) {
    return invalidBooking(
      "Invalid ticket price."
    );
  }

  const totalMinorUnits =
    priceMinorUnits * BigInt(ticketCount);

  if (totalMinorUnits > MAX_PRICE_MINOR_UNITS) {
    return invalidBooking(
      "Total booking price exceeds the allowed limit."
    );
  }

  return {
    ticketCount,
    totalPrice: formatMinorUnits(totalMinorUnits),
    error: null,
  };
}
