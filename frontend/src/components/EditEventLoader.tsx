import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import { ApiError } from "../api/client";
import { EventForm } from "./EventForm";
import { EventFormPreview } from "./EventFormPreview";

import {
  listUpcomingEvents,
  updateEvent,
} from "../events/events.api";

import {
  eventToFormValues,
  preserveUnchangedDateTime,
} from "../events/eventEditConversion";

import type {
  EventFormValues,
} from "../events/eventFormValidation";

import type {
  Event,
  UpdateEventInput,
  EventMutationResponse,
} from "../types/event";

interface EditEventLoaderProps {
  token: string;
  eventId: string;
  onSubmittingChange: (value: boolean) => void;
}

type LoadState =
  | {
      status: "loading";
    }
  | {
      status: "error";
      message: string;
    }
  | {
      status: "not-found";
    }
  | {
      status: "success";
      event: Event;
      values: EventFormValues;
    };

function isValidEvent(event: Event): boolean {
  return (
    typeof event?.id === "string" &&
    event.id.length > 0 &&
    typeof event.eventCode === "string" &&
    typeof event.name === "string" &&
    typeof event.venue === "string" &&
    typeof event.category === "string" &&
    typeof event.dateTime === "string" &&
    typeof event.ticketPrice === "string" &&
    /^\d+(\.\d{1,2})?$/.test(event.ticketPrice) &&
    Number(event.ticketPrice) <= 9999999999.99 &&
    Number.isSafeInteger(event.availableSeats) &&
    event.availableSeats >= 0 &&
    event.availableSeats <= 2147483647
  );
}

export function EditEventLoader({
  token,
  eventId,
  onSubmittingChange,
}: EditEventLoaderProps) {
  const navigate = useNavigate();

  const requestId = useRef(0);
  const submissionLock = useRef(false);
  const operationId = useRef(0);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [submitError, setSubmitError] =
    useState<string | null>(null);

  const [submissionBlocked, setSubmissionBlocked] =
    useState(false);

  const [draftValues, setDraftValues] =
    useState<EventFormValues | null>(null);

  useEffect(() => {
    return () => {
      operationId.current += 1;
      submissionLock.current = false;
    };
  }, []);

  const [loadState, setLoadState] =
    useState<LoadState>({
      status: "loading",
    });

  const loadEvent = useCallback(() => {
    const currentRequest = ++requestId.current;

    void listUpcomingEvents(token)
      .then((response) => {
        if (
          currentRequest !== requestId.current
        ) {
          return;
        }

        if (!Array.isArray(response?.events)) {
          throw new Error(
            "Invalid event list response."
          );
        }

        const event = response.events.find(
          (item) => item?.id === eventId
        );

        if (!event) {
          setLoadState({
            status: "not-found",
          });

          return;
        }

        if (!isValidEvent(event)) {
          throw new Error(
            "Invalid event details received."
          );
        }

        const values = eventToFormValues(event);

        setDraftValues(values);
        setLoadState({
          status: "success",
          event,
          values,
        });
      })
      .catch((error: unknown) => {
        if (
          currentRequest !== requestId.current
        ) {
          return;
        }

        setLoadState({
          status: "error",
          message:
            error instanceof ApiError
              ? error.message
              : "Unable to load valid event details. Please try again.",
        });
      });
  }, [token, eventId]);

  useEffect(() => {
    loadEvent();

    return () => {
      requestId.current += 1;
    };
  }, [loadEvent]);

  function isValidUpdateResponse(
    response: EventMutationResponse,
    input: UpdateEventInput
  ): boolean {
    return (
      typeof response?.message === "string" &&
      response.message.trim().length > 0 &&
      response.event?.id === eventId &&
      response.event.eventCode === input.eventCode
    );
  }

  function handleCancel() {
    if (submissionLock.current) {
      return;
    }

    void navigate("/admin");
  }

  async function handleUpdate(
    input: UpdateEventInput
  ): Promise<void> {
    if (
      submissionLock.current ||
      submissionBlocked ||
      loadState.status !== "success"
    ) {
      return;
    }

    submissionLock.current = true;

    const currentOperation =
      ++operationId.current;

    setIsSubmitting(true);
    onSubmittingChange(true);
    setSubmitError(null);

    try {
      const payload = preserveUnchangedDateTime(
        loadState.event,
        input
      );

      const response = await updateEvent(
        token,
        eventId,
        payload
      );

      if (
        currentOperation !== operationId.current
      ) {
        return;
      }

      if (!isValidUpdateResponse(response, payload)) {
        throw new Error(
          "Invalid event update response."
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
        error.status === 404
      ) {
        setSubmissionBlocked(true);

        setSubmitError(
          `${error.message}. Return to Manage Events to refresh your event list.`
        );
      } else if (
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500 &&
        error.status !== 408
      ) {
        setSubmitError(error.message);
      } else {
        setSubmissionBlocked(true);

        const detail =
          error instanceof ApiError
            ? error.message
            : "Unable to confirm event update.";

        setSubmitError(
          `${detail} The update outcome is uncertain. Please check your event list before trying again.`
        );
      }
    } finally {
      if (
        currentOperation === operationId.current
      ) {
        submissionLock.current = false;
        setIsSubmitting(false);
        onSubmittingChange(false);
      }
    }
  }

  function handleRetry() {
    setLoadState({
      status: "loading",
    });

    loadEvent();
  }

  if (loadState.status === "loading") {
    return (
      <div
        role="status"
        className="rounded-2xl border border-[var(--color-border-subtle)] bg-white p-8 text-center shadow-[var(--shadow-card)]"
      >
        <p className="text-sm font-medium text-[var(--color-text-secondary)]">
          Loading event details...
        </p>
      </div>
    );
  }

  if (loadState.status === "not-found") {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-xs"
      >
        <h2 className="font-display font-semibold text-amber-900">
          Event not found
        </h2>

        <p className="mt-2 text-sm text-amber-800">
          This event may have been removed or
          may no longer be upcoming. Return to
          Manage Events to view available events.
        </p>
      </div>
    );
  }

  if (loadState.status === "error") {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-xs">
        <div role="alert">
          <h2 className="font-display font-semibold text-red-900">
            Unable to load event
          </h2>

          <p className="mt-2 text-sm text-red-800">
            {loadState.message}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRetry}
          className="mt-4 min-h-[44px] rounded-xl bg-[var(--color-brand-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-brand-primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 motion-reduce:transition-none"
        >
          Retry
        </button>
      </div>
    );
  }

  const previewValues = draftValues ?? loadState.values;

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      <div className="min-w-0 lg:col-span-7">
        <EventForm
          key={loadState.event.id}
          mode="edit"
          initialValues={loadState.values}
          isSubmitting={isSubmitting}
          submissionDisabled={submissionBlocked}
          submitError={submitError}
          onValuesChange={setDraftValues}
          onSubmit={(input) => {
            void handleUpdate(input);
          }}
          onCancel={handleCancel}
        />
      </div>

      <div className="min-w-0 lg:col-span-5 lg:sticky lg:top-24">
        <EventFormPreview values={previewValues} />
      </div>
    </div>
  );
}
