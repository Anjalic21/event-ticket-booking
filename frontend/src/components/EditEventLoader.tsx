import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import { ApiError } from "../api/client";
import { EventForm } from "./EventForm";

import {
  listUpcomingEvents,
} from "../events/events.api";

import {
  eventToFormValues,
} from "../events/eventEditConversion";

import type {
  EventFormValues,
} from "../events/eventFormValidation";

import type { Event } from "../types/event";

interface EditEventLoaderProps {
  token: string;
  eventId: string;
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
}: EditEventLoaderProps) {
  const navigate = useNavigate();

  const requestId = useRef(0);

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
        className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs"
      >
        <p className="text-sm text-slate-600">
          Loading event details...
        </p>
      </div>
    );
  }

  if (loadState.status === "not-found") {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-amber-200 bg-amber-50 p-6"
      >
        <h2 className="font-semibold text-amber-900">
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
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <div role="alert">
          <h2 className="font-semibold text-red-900">
            Unable to load event
          </h2>

          <p className="mt-2 text-sm text-red-800">
            {loadState.message}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRetry}
          className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
        Event details are loaded. Saving changes
        will be enabled in the next development
        stage.
      </p>

      <EventForm
        key={loadState.event.id}
        mode="edit"
        initialValues={loadState.values}
        isSubmitting={false}
        submissionDisabled={true}
        submitError={null}
        onSubmit={() => undefined}
        onCancel={() => {
          void navigate("/admin");
        }}
      />
    </div>
  );
}
