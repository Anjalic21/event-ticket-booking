
export interface Event {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  availableSeats: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventsResponse {
  events: Event[];
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  availableSeats: number;
}

export type UpdateEventInput = CreateEventInput;

export interface AddSeatsInput {
  seatCount: number;
}

export interface EventMutationResponse {
  message: string;
  event: Event;
}

export interface DeleteEventResponse {
  message: string;
}
