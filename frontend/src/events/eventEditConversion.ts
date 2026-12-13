import type {
  Event,
  UpdateEventInput,
} from "../types/event";

import type {
  EventFormValues,
} from "./eventFormValidation";

export function eventToFormValues(
  event: Event
): EventFormValues {
  void event;

  throw new Error(
    "Event conversion not implemented."
  );
}

export function preserveUnchangedDateTime(
  event: Event,
  input: UpdateEventInput
): UpdateEventInput {
  void event;

  return input;
}
