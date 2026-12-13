export interface AddSeatsValidationResult {
  seatCount: number | null;
  projectedAvailableSeats: number | null;
  error: string | null;
}

export function validateAddSeats(
  quantity: string,
  availableSeats: number
): AddSeatsValidationResult {
  void quantity;
  void availableSeats;

  return {
    seatCount: null,
    projectedAvailableSeats: null,
    error: null,
  };
}
