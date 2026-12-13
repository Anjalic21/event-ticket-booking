import {
  useId,
  useState,
  type FormEvent,
} from "react";

import { AlertCircle, Loader2 } from "lucide-react";

import type { CreateEventInput } from "../types/event";

import {
  validateEventForm,
  type EventFormValues,
  type EventFormErrors,
} from "../events/eventFormValidation";

export interface EventFormProps {
  mode: "create" | "edit";
  initialValues?: EventFormValues;
  isSubmitting: boolean;
  submissionDisabled?: boolean;
  submitError: string | null;
  onSubmit: (input: CreateEventInput) => void;
  onCancel: () => void;
}

const EMPTY_VALUES: EventFormValues = {
  eventCode: "",
  name: "",
  venue: "",
  category: "",
  dateTime: "",
  ticketPrice: "",
  availableSeats: "",
};

interface FieldConfig {
  name: keyof EventFormValues;
  label: string;
  type: "text" | "datetime-local";
  inputMode?: "decimal" | "numeric";
  placeholder?: string;
  helpText?: string;
  fullWidth?: boolean;
}

const FIELDS: FieldConfig[] = [
  {
    name: "eventCode",
    label: "Event Code",
    type: "text",
    placeholder: "MUSIC001",
    helpText: "Each event must have a unique code.",
  },
  {
    name: "name",
    label: "Event Name",
    type: "text",
    placeholder: "Summer Music Festival",
  },
  {
    name: "venue",
    label: "Venue",
    type: "text",
    placeholder: "City Arena",
  },
  {
    name: "category",
    label: "Category",
    type: "text",
    placeholder: "Music",
  },
  {
    name: "dateTime",
    label: "Event Date and Time",
    type: "datetime-local",
    helpText: "Enter the date and time in your local timezone.",
    fullWidth: true,
  },
  {
    name: "ticketPrice",
    label: "Ticket Price",
    type: "text",
    inputMode: "decimal",
    placeholder: "499.99",
    helpText: "Enter 0 for a free event.",
  },
  {
    name: "availableSeats",
    label: "Available Seats",
    type: "text",
    inputMode: "numeric",
    placeholder: "100",
    helpText: "Enter a non-negative whole number.",
  },
];

export function EventForm({
  mode,
  initialValues,
  isSubmitting,
  submissionDisabled = false,
  submitError,
  onSubmit,
  onCancel,
}: EventFormProps) {
  const formId = useId();

  const [values, setValues] = useState<EventFormValues>(
    () => ({
      ...EMPTY_VALUES,
      ...initialValues,
    })
  );

  const [errors, setErrors] =
    useState<EventFormErrors>({});

  const isCreateMode = mode === "create";

  const submitLabel = isCreateMode
    ? "Create Event"
    : "Save Changes";

  const pendingLabel = isCreateMode
    ? "Creating event..."
    : "Saving changes...";

  function handleFieldChange(
    field: keyof EventFormValues,
    value: string
  ) {
    if (isSubmitting) {
      return;
    }

    setValues((previous) => ({
      ...previous,
      [field]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [field]: undefined,
    }));
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isSubmitting || submissionDisabled) {
      return;
    }

    const result = validateEventForm(values);

    setErrors(result.errors);

    if (!result.input) {
      const firstInvalidField = FIELDS.find(
        (field) => result.errors[field.name]
      );

      if (firstInvalidField) {
        document
          .getElementById(
            `${formId}-${firstInvalidField.name}`
          )
          ?.focus();
      }

      return;
    }

    onSubmit(result.input);
  }

  function handleCancel() {
    if (!isSubmitting) {
      onCancel();
    }
  }

  return (
    <form
      aria-label="Event form"
      aria-busy={isSubmitting}
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Event Details
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Complete all required fields to{" "}
          {isCreateMode
            ? "create your event."
            : "update your event."}
        </p>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle
            className="mt-0.5 h-5 w-5 shrink-0"
            aria-hidden="true"
          />

          <span>{submitError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {FIELDS.map((field) => {
          const inputId = `${formId}-${field.name}`;
          const errorId = `${inputId}-error`;
          const helpId = `${inputId}-help`;

          const error = errors[field.name];

          const describedBy = error
            ? errorId
            : field.helpText
              ? helpId
              : undefined;

          return (
            <div
              key={field.name}
              className={
                field.fullWidth
                  ? "min-w-0 sm:col-span-2"
                  : "min-w-0"
              }
            >
              <label
                htmlFor={inputId}
                className="block text-sm font-medium text-slate-700"
              >
                {field.label}

                <span
                  aria-hidden="true"
                  className="ml-1 text-red-500"
                >
                  *
                </span>
              </label>

              <input
                id={inputId}
                name={field.name}
                type={field.type}
                inputMode={field.inputMode}
                placeholder={field.placeholder}
                value={values[field.name]}
                onChange={(event) => {
                  handleFieldChange(
                    field.name,
                    event.target.value
                  );
                }}
                required
                disabled={isSubmitting}
                aria-invalid={Boolean(error)}
                aria-describedby={describedBy}
                className={`mt-1.5 block min-w-0 w-full rounded-lg border bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70 ${
                  error
                    ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                    : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-200"
                }`}
              />

              {error ? (
                <p
                  id={errorId}
                  className="mt-1.5 text-sm text-red-600"
                >
                  {error}
                </p>
              ) : field.helpText ? (
                <p
                  id={helpId}
                  className="mt-1.5 text-xs text-slate-500"
                >
                  {field.helpText}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      {isSubmitting && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg bg-indigo-50 px-4 py-3 text-sm text-indigo-700"
        >
          <Loader2
            className="h-4 w-4 animate-spin"
            aria-hidden="true"
          />

          <span>{pendingLabel} Please wait.</span>
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={handleCancel}
          disabled={isSubmitting}
          className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isSubmitting || submissionDisabled}
          className="flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting && (
            <Loader2
              className="h-4 w-4 animate-spin"
              aria-hidden="true"
            />
          )}

          {isSubmitting ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
