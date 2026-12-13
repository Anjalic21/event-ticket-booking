import type { CreateEventInput } from "../types/event";
import type { EventFormValues } from "../events/eventFormValidation";

export interface EventFormProps {
  mode: "create" | "edit";
  initialValues?: EventFormValues;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: (input: CreateEventInput) => void;
  onCancel: () => void;
}

export function EventForm(props: EventFormProps) {
  void props;

  return <div>Event form coming soon.</div>;
}
