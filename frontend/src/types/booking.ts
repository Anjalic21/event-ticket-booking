export type BookingStatus =
  | "CONFIRMED"
  | "CANCELLED";

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  ticketCount: number;
  totalPrice: string;
  bookedAt: string;
  status: BookingStatus;
}

export interface BookEventInput {
  ticketCount: number;
}

export interface BookEventResponse {
  message: string;
  booking: Booking;
}
