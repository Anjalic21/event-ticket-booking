import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Link,
  useNavigate,
  useParams,
} from "react-router-dom";

import { ArrowLeft, ShieldCheck } from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import { EventForm } from "../components/EventForm";
import { EventFormPreview } from "../components/EventFormPreview";
import { EditEventLoader } from "../components/EditEventLoader";
import { createEvent } from "../events/events.api";
import type { EventFormValues } from "../events/eventFormValidation";

import type {
  CreateEventInput,
  EventMutationResponse,
} from "../types/event";

const EMPTY_PREVIEW_VALUES: EventFormValues = {
  eventCode: "",
  name: "",
  venue: "",
  category: "",
  dateTime: "",
  ticketPrice: "",
  availableSeats: "",
};

interface AdminEventFormPageProps {
  mode: "create" | "edit";
}

function isValidCreationResponse(
  response: EventMutationResponse,
  input: CreateEventInput
): boolean {
  return (
    typeof response?.message === "string" &&
    response.message.trim().length > 0 &&
    typeof response.event?.id === "string" &&
    response.event.id.trim().length > 0 &&
    response.event.eventCode === input.eventCode
  );
}

function PageHeader({
  mode,
  eventId,
  isSubmitting = false,
}: {
  mode: "create" | "edit";
  eventId?: string;
  isSubmitting?: boolean;
}) {
  const isEdit = mode === "edit";

  return (
    <div className="space-y-3">
      {isSubmitting ? (
        <span
          aria-disabled="true"
          className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-slate-400"
        >
          <ArrowLeft
            className="h-4 w-4"
            aria-hidden="true"
          />
          Back to Manage Events
        </span>
      ) : (
        <Link
          to="/admin"
          className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-semibold text-[var(--color-brand-primary)] transition-colors hover:text-[var(--color-brand-primary-hover)] focus:outline-none focus:underline motion-reduce:transition-none"
        >
          <ArrowLeft
            className="h-4 w-4"
            aria-hidden="true"
          />
          Back to Manage Events
        </Link>
      )}

      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.16em] text-[var(--color-brand-primary)]">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Eventora Studio</span>
          <span aria-hidden="true">•</span>
          <span className="text-[var(--color-text-secondary)]">
            Administrator workspace
          </span>
        </p>

        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--color-text-primary)]">
          {isEdit ? "Edit Event" : "Create Event"}
        </h1>

        <p className="text-sm text-[var(--color-text-secondary)] sm:text-base">
          {isEdit
            ? `Update details for event ${eventId ?? ""}.`
            : "Add a new upcoming event to the catalog."}
        </p>
      </div>
    </div>
  );
}

function CreateEventPage({
  token,
}: {
  token: string;
}) {
  const navigate = useNavigate();

  const submissionLock = useRef(false);
  const operationId = useRef(0);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [submitError, setSubmitError] =
    useState<string | null>(null);

  const [uncertainOutcome, setUncertainOutcome] =
    useState(false);

  const [previewValues, setPreviewValues] =
    useState<EventFormValues>(EMPTY_PREVIEW_VALUES);

  useEffect(() => {
    return () => {
      operationId.current += 1;
      submissionLock.current = false;
    };
  }, []);

  function handleCancel() {
    if (submissionLock.current) {
      return;
    }

    void navigate("/admin");
  }

  async function handleCreate(
    input: CreateEventInput
  ): Promise<void> {
    if (
      submissionLock.current ||
      uncertainOutcome
    ) {
      return;
    }

    submissionLock.current = true;

    const currentOperation =
      ++operationId.current;

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await createEvent(
        token,
        input
      );

      if (
        currentOperation !== operationId.current
      ) {
        return;
      }

      if (
        !isValidCreationResponse(response, input)
      ) {
        throw new Error(
          "Invalid event creation response."
        );
      }

      void navigate("/admin", {
        replace: true,
      });
    } catch (error: unknown) {
      if (
        currentOperation !== operationId.current
      ) {
        return;
      }

      if (
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500 &&
        error.status !== 408
      ) {
        setSubmitError(error.message);
      } else {
        setUncertainOutcome(true);

        const detail =
          error instanceof ApiError
            ? error.message
            : "Unable to confirm event creation.";

        setSubmitError(
          `${detail} The creation outcome is uncertain. Please check your event list before trying again.`
        );
      }
    } finally {
      if (
        currentOperation === operationId.current
      ) {
        submissionLock.current = false;
        setIsSubmitting(false);
      }
    }
  }

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        mode="create"
        isSubmitting={isSubmitting}
      />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        <div className="min-w-0 lg:col-span-7">
          <EventForm
            mode="create"
            isSubmitting={isSubmitting}
            submitError={submitError}
            submissionDisabled={uncertainOutcome}
            onValuesChange={setPreviewValues}
            onSubmit={(input) => {
              void handleCreate(input);
            }}
            onCancel={handleCancel}
          />
        </div>

        <div className="min-w-0 lg:col-span-5 lg:sticky lg:top-24">
          <EventFormPreview values={previewValues} />
        </div>
      </div>
    </section>
  );
}

function EditEventPage({
  token,
  eventId,
}: {
  token: string;
  eventId: string;
}) {
  const [isSubmitting, setIsSubmitting] =
    useState(false);

  return (
    <section className="mx-auto max-w-6xl space-y-6">
      <PageHeader
        mode="edit"
        eventId={eventId}
        isSubmitting={isSubmitting}
      />

      <EditEventLoader
        token={token}
        eventId={eventId}
        onSubmittingChange={setIsSubmitting}
      />
    </section>
  );
}

export function AdminEventFormPage({
  mode,
}: AdminEventFormPageProps) {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();

  if (mode === "edit") {
    if (!token) {
      return null;
    }

    if (!id) {
      return (
        <section className="mx-auto max-w-6xl space-y-6">
          <PageHeader mode="edit" />

          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800"
          >
            Event not found. Missing event ID.
          </div>
        </section>
      );
    }

    return (
      <EditEventPage
        key={JSON.stringify([token, id])}
        token={token}
        eventId={id}
      />
    );
  }

  if (!token) {
    return null;
  }

  return (
    <CreateEventPage
      key={token}
      token={token}
    />
  );
}
