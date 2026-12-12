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

export interface BookingEvent {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
}

export interface BookingWithEvent extends Booking {
  event: BookingEvent;
}

export interface MyBookingsResponse {
  bookings: BookingWithEvent[];
}

export interface CancelBookingResponse {
  message: string;
  booking: Booking;
}
