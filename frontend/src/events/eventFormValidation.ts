import type { CreateEventInput } from "../types/event";

export interface EventFormValues {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: string;
  availableSeats: string;
}

export type EventFormErrors = Partial<
  Record<keyof EventFormValues, string>
>;

export interface EventFormValidationResult {
  errors: EventFormErrors;
  input: CreateEventInput | null;
}

export function validateEventForm(
  values: EventFormValues
): EventFormValidationResult {
  void values;

  return {
    errors: {},
    input: null,
  };
}
