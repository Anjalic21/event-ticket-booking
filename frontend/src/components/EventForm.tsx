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
  onValuesChange?: (values: EventFormValues) => void;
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
    fullWidth: true,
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

const FIELD_MAP = new Map<keyof EventFormValues, FieldConfig>(
  FIELDS.map((field) => [field.name, field])
);

const FORM_SECTIONS: {
  title: string;
  description: string;
  fieldNames: (keyof EventFormValues)[];
}[] = [
  {
    title: "Event information",
    description: "Core event identity and discovery category.",
    fieldNames: ["eventCode", "category", "name"],
  },
  {
    title: "Schedule and location",
    description: "Where and when guests will experience the event.",
    fieldNames: ["venue", "dateTime"],
  },
  {
    title: "Pricing and inventory",
    description: "Ticket pricing and starting seat availability.",
    fieldNames: ["ticketPrice", "availableSeats"],
  },
];

export function EventForm({
  mode,
  initialValues,
  isSubmitting,
  submissionDisabled = false,
  submitError,
  onValuesChange,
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

    const nextValues: EventFormValues = {
      ...values,
      [field]: value,
    };

    setValues(nextValues);
    onValuesChange?.(nextValues);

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
      className="space-y-6 rounded-2xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-card)] sm:p-8"
    >
      <div>
        <h2 className="font-display text-lg font-bold text-[var(--color-text-primary)]">
          Event Details
        </h2>

        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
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
            className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-status-error)]"
            aria-hidden="true"
          />

          <span>{submitError}</span>
        </div>
      )}

      <div className="space-y-6">
        {FORM_SECTIONS.map((section) => (
          <fieldset
            key={section.title}
            className="space-y-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-light)]/60 p-4 sm:p-5"
          >
            <div className="border-b border-[var(--color-border-subtle)] pb-2.5">
              <legend className="font-display text-sm font-bold text-[var(--color-text-primary)]">
                {section.title}
              </legend>
              <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                {section.description}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {section.fieldNames.map((fieldName) => {
                const field = FIELD_MAP.get(fieldName);
                if (!field) {
                  return null;
                }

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
                      className="block text-sm font-semibold text-[var(--color-text-primary)]"
                    >
                      {field.label}

                      <span
                        aria-hidden="true"
                        className="ml-1 text-[var(--color-status-error)]"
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
                      className={`mt-1.5 block min-h-[44px] w-full min-w-0 rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:opacity-70 motion-reduce:transition-none ${
                        error
                          ? "border-red-300 focus:border-[var(--color-status-error)] focus:ring-red-200"
                          : "border-[var(--color-border-subtle)] focus:border-[var(--color-brand-secondary)] focus:ring-[var(--color-brand-secondary)]/25"
                      }`}
                    />

                    {error ? (
                      <p
                        id={errorId}
                        className="mt-1.5 text-sm font-medium text-[var(--color-status-error)]"
                      >
                        {error}
                      </p>
                    ) : field.helpText ? (
                      <p
                        id={helpId}
                        className="mt-1.5 text-xs text-[var(--color-text-secondary)]"
                      >
                        {field.helpText}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      {isSubmitting && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#6D28D9]/20 bg-[#6D28D9]/5 px-4 py-3 text-sm font-medium text-[var(--color-brand-primary)]"
        >
          <Loader2
            className="h-4 w-4 animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />

          <span>{pendingLabel} Please wait.</span>
        </div>
      )}

      <div className="flex flex-col-reverse gap-3 border-t border-[var(--color-border-subtle)] pt-6 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={handleCancel}
          disabled={isSubmitting}
          className="min-h-[44px] rounded-xl border border-[var(--color-border-subtle)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-light)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
        >
          Cancel
        </button>

        <button
          type="submit"
          disabled={isSubmitting || submissionDisabled}
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--color-brand-primary)] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-brand-primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
        >
          {isSubmitting && (
            <Loader2
              className="h-4 w-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          )}

          {isSubmitting ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}
