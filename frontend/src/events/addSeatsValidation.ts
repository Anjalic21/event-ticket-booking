export interface AddSeatsValidationResult {
  seatCount: number | null;
  projectedAvailableSeats: number | null;
  error: string | null;
}

const MAX_SEATS = 2147483647;
const SEAT_PATTERN = /^\d+$/;

function invalidResult(
  error: string
): AddSeatsValidationResult {
  return {
    seatCount: null,
    projectedAvailableSeats: null,
    error,
  };
}

export function validateAddSeats(
  quantity: string,
  availableSeats: number
): AddSeatsValidationResult {
  if (
    !Number.isSafeInteger(availableSeats) ||
    availableSeats < 0 ||
    availableSeats > MAX_SEATS
  ) {
    return invalidResult(
      "Invalid existing event inventory."
    );
  }

  const normalizedQuantity = quantity.trim();

  if (!normalizedQuantity) {
    return invalidResult(
      "Seat quantity is required."
    );
  }

  if (!SEAT_PATTERN.test(normalizedQuantity)) {
    return invalidResult(
      "Enter a positive whole number of seats."
    );
  }

  const seatCount = Number(normalizedQuantity);

  if (seatCount === 0) {
    return invalidResult(
      "Enter a positive whole number of seats."
    );
  }

  if (
    !Number.isSafeInteger(seatCount) ||
    seatCount > MAX_SEATS - availableSeats
  ) {
    return invalidResult(
      "Adding seats would exceed the supported inventory limit."
    );
  }

  return {
    seatCount,
    projectedAvailableSeats:
      availableSeats + seatCount,
    error: null,
  };
}
