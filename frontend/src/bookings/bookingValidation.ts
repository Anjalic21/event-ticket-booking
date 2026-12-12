export interface BookingValidationResult {
  ticketCount: number | null;
  totalPrice: string | null;
  error: string | null;
}

export function validateBooking(
  quantity: string,
  availableSeats: number,
  ticketPrice: string
): BookingValidationResult {
  void quantity;
  void availableSeats;
  void ticketPrice;

  throw new Error("Not implemented");
}
