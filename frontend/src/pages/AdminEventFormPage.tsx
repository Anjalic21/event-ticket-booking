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

import { ArrowLeft } from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import { EventForm } from "../components/EventForm";
import { EditEventLoader } from "../components/EditEventLoader";
import { createEvent } from "../events/events.api";

import type {
  CreateEventInput,
  EventMutationResponse,
} from "../types/event";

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
    <div>
      {isSubmitting ? (
        <span
          aria-disabled="true"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400"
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
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:underline"
        >
          <ArrowLeft
            className="h-4 w-4"
            aria-hidden="true"
          />
          Back to Manage Events
        </Link>
      )}

      <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
        {isEdit ? "Edit Event" : "Create Event"}
      </h1>

      <p className="mt-1 text-sm text-slate-600">
        {isEdit
          ? `Update details for event ${eventId ?? ""}.`
          : "Add a new upcoming event to the catalog."}
      </p>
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
    <section className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        mode="create"
        isSubmitting={isSubmitting}
      />

      <EventForm
        mode="create"
        isSubmitting={isSubmitting}
        submitError={submitError}
        submissionDisabled={uncertainOutcome}
        onSubmit={(input) => {
          void handleCreate(input);
        }}
        onCancel={handleCancel}
      />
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
    <section className="mx-auto max-w-4xl space-y-6">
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
        <section className="mx-auto max-w-4xl space-y-6">
          <PageHeader mode="edit" />

          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800"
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
