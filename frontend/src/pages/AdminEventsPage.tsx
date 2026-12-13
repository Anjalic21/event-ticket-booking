import AddSeatsDialog from "../components/AddSeatsDialog";
import { validateAddSeats } from "../events/addSeatsValidation";
import DeleteEventDialog from "../components/DeleteEventDialog";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Pencil,
  Trash2,
  CalendarDays,
  MapPin,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { listUpcomingEvents, deleteEvent, addSeats } from "../events/events.api";
import { ApiError } from "../api/client";
import type { Event } from "../types/event";

type FetchState =
  | { status: "loading" }
  | { status: "success"; events: Event[] }
  | { status: "error"; message: string };

function formatPrice(price: string): string {
  return Number(price).toFixed(2);
}

function formatDateTime(dateTime: string): string {
  return new Date(dateTime).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function EventSummary({ events }: { events: Event[] }) {
  const availableSeats = events.reduce(
    (total, event) => total + event.availableSeats,
    0
  );

  const soldOutEvents = events.filter(
    (event) => event.availableSeats === 0
  ).length;

  const statistics = [
    { label: "Total events", value: events.length },
    { label: "Available seats", value: availableSeats },
    { label: "Sold out events", value: soldOutEvents },
  ];

  return (
    <section
      aria-label="Event summary"
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >
      {statistics.map((stat) => (
        <div
          key={stat.label}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
        >
          <p className="text-sm font-medium text-slate-600">
            {stat.label}
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {stat.value}
          </p>
        </div>
      ))}
    </section>
  );
}

function AdminEventCard({
  event,
  onDelete,
  onAddSeats,
}: {
  event: Event;
  onDelete: (event: Event) => void;
  onAddSeats: (event: Event) => void;
}) {
  const soldOut = event.availableSeats === 0;

  return (
    <article
      aria-label={event.name}
      className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-words text-xs font-medium text-slate-500">
            {event.eventCode}
          </p>

          <h2 className="mt-1 break-words text-lg font-semibold text-slate-900">
            {event.name}
          </h2>

          <p className="mt-2 inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
            {event.category}
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            soldOut
              ? "bg-red-50 text-red-700"
              : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {soldOut ? "Sold out" : "Available"}
        </span>
      </div>

      <div className="mt-5 space-y-3 text-sm text-slate-600">
        <div className="flex items-start gap-2">
          <MapPin
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span className="break-words">{event.venue}</span>
        </div>

        <div className="flex items-start gap-2">
          <CalendarDays
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <span>{formatDateTime(event.dateTime)}</span>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4">
        <div className="min-w-0">
          <dt className="text-xs text-slate-500">
            Ticket price
          </dt>
          <dd className="mt-1 break-words font-semibold text-slate-900">
            {formatPrice(event.ticketPrice)}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-xs text-slate-500">
            Available seats
          </dt>
          <dd className="mt-1 break-words font-semibold text-slate-900">
            {event.availableSeats}
          </dd>
        </div>
      </dl>

      <div className="mt-5 grid grid-cols-1 gap-2 border-t border-slate-100 pt-4 sm:grid-cols-3">
        <Link
          to={`/admin/events/${encodeURIComponent(event.id)}/edit`}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 px-3 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Edit
        </Link>

        <button
          type="button"
          onClick={() => onAddSeats(event)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 px-3 py-2.5 text-sm font-medium text-indigo-700 hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Seats
        </button>

        <button
          type="button"
          onClick={() => onDelete(event)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 px-3 py-2.5 text-sm font-medium text-red-700 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Delete
        </button>
      </div>
    </article>
  );
}

function AdminDashboard({ token }: { token: string }) {
  const requestId = useRef(0);
  const deletionOperation = useRef(0);
  const deletionLock = useRef(false);
  const additionOperation = useRef(0);
  const additionLock = useRef(false);

  const [additionEvent, setAdditionEvent] =
    useState<Event | null>(null);

  const [isAddingSeats, setIsAddingSeats] =
    useState(false);

  const [additionError, setAdditionError] =
    useState<string | null>(null);

  const [additionSuccess, setAdditionSuccess] =
    useState<string | null>(null);

  const [additionWarning, setAdditionWarning] =
    useState<string | null>(null);

  const [additionUncertain, setAdditionUncertain] =
    useState(false);

  const [isDeleting, setIsDeleting] = useState(false);
  const [deletionError, setDeletionError] =
    useState<string | null>(null);
  const [deletionSuccess, setDeletionSuccess] =
    useState<string | null>(null);
  const [deletionWarning, setDeletionWarning] =
    useState<string | null>(null);
  const [uncertainOutcome, setUncertainOutcome] =
    useState(false);

  const [selectedEvent, setSelectedEvent] =
    useState<Event | null>(null);

  const [fetchState, setFetchState] = useState<FetchState>({
    status: "loading",
  });

  const loadEvents = useCallback(() => {
    const currentRequest = ++requestId.current;

    void listUpcomingEvents(token)
      .then((response) => {
        if (currentRequest !== requestId.current) {
          return;
        }

        if (!Array.isArray(response?.events)) {
          throw new Error("Invalid event response");
        }

        setFetchState({
          status: "success",
          events: response.events,
        });
      })
      .catch((error: unknown) => {
        if (currentRequest !== requestId.current) {
          return;
        }

        setFetchState({
          status: "error",
          message:
            error instanceof ApiError
              ? error.message
              : "Unable to retrieve events. Please try again.",
        });
      });
  }, [token]);

  useEffect(() => {
    loadEvents();

    return () => {
      requestId.current += 1;
      deletionOperation.current += 1;
      deletionLock.current = false;
      additionOperation.current += 1;
      additionLock.current = false;
    };
  }, [loadEvents]);

  function handleOpenDelete(event: Event) {
    if (
      selectedEvent ||
      additionEvent ||
      additionLock.current ||
      deletionLock.current ||
      fetchState.status !== "success"
    ) {
      return;
    }

    setAdditionSuccess(null);
    setAdditionWarning(null);
    setDeletionError(null);
    setDeletionSuccess(null);
    setDeletionWarning(null);
    setUncertainOutcome(false);
    setSelectedEvent(event);
  }

  function handleCloseDelete() {
    if (deletionLock.current) {
      return;
    }

    setSelectedEvent(null);
    setDeletionError(null);

    if (uncertainOutcome) {
      setDeletionWarning(
        "The deletion outcome is uncertain. Review the refreshed event list before trying again."
      );

      setFetchState({ status: "loading" });
      loadEvents();
    }

    setUncertainOutcome(false);
  }

  async function handleConfirmDelete() {
    if (
      !selectedEvent ||
      deletionLock.current ||
      uncertainOutcome ||
      fetchState.status !== "success"
    ) {
      return;
    }

    const eventId = selectedEvent.id;
    const currentOperation = ++deletionOperation.current;

    deletionLock.current = true;

    setIsDeleting(true);
    setDeletionError(null);
    setDeletionSuccess(null);
    setDeletionWarning(null);

    try {
      const response = await deleteEvent(token, eventId);

      if (currentOperation !== deletionOperation.current) {
        return;
      }

      if (
        typeof response?.message !== "string" ||
        !response.message.trim()
      ) {
        throw new Error(
          "Invalid deletion response from the server."
        );
      }

      setSelectedEvent(null);
      setDeletionSuccess(response.message);

      setFetchState({ status: "loading" });

      loadEvents();
    } catch (error: unknown) {
      if (currentOperation !== deletionOperation.current) {
        return;
      }

      if (error instanceof ApiError && error.status === 404) {
        setSelectedEvent(null);
        setDeletionWarning(error.message);

        setFetchState({ status: "loading" });

        loadEvents();
      } else if (
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500 &&
        error.status !== 408
      ) {
        setDeletionError(error.message);
      } else {
        setUncertainOutcome(true);

        const detail =
          error instanceof Error
            ? error.message
            : "Unable to confirm event deletion.";

        setDeletionError(
          detail +
          " The deletion outcome is uncertain. Close this dialog to refresh the event list before trying again."
        );
      }
    } finally {
      if (currentOperation === deletionOperation.current) {
        deletionLock.current = false;
        setIsDeleting(false);
      }
    }
  }

  function handleOpenAddSeats(event: Event) {
    if (
      selectedEvent ||
      additionEvent ||
      deletionLock.current ||
      additionLock.current ||
      fetchState.status !== "success"
    ) {
      return;
    }

    setDeletionSuccess(null);
    setDeletionWarning(null);

    setAdditionError(null);
    setAdditionSuccess(null);
    setAdditionWarning(null);
    setAdditionUncertain(false);
    setAdditionEvent(event);
  }

  function handleCloseAddSeats() {
    if (additionLock.current) {
      return;
    }

    setAdditionEvent(null);
    setAdditionError(null);

    if (additionUncertain) {
      setAdditionWarning(
        "The seat addition outcome is uncertain. Review the refreshed inventory before trying again."
      );

      setFetchState({ status: "loading" });
      loadEvents();
    }

    setAdditionUncertain(false);
  }

  async function handleConfirmAddSeats(
    seatCount: number
  ) {
    if (
      !additionEvent ||
      selectedEvent ||
      deletionLock.current ||
      additionLock.current ||
      additionUncertain ||
      fetchState.status !== "success"
    ) {
      return;
    }

    const validation = validateAddSeats(
      String(seatCount),
      additionEvent.availableSeats
    );

    if (
      validation.error !== null ||
      validation.seatCount !== seatCount
    ) {
      setAdditionError(
        validation.error ?? "Invalid seat quantity."
      );
      return;
    }

    const eventId = additionEvent.id;
    const currentOperation =
      ++additionOperation.current;

    additionLock.current = true;

    setIsAddingSeats(true);
    setAdditionError(null);
    setAdditionSuccess(null);
    setAdditionWarning(null);

    try {
      const response = await addSeats(
        token,
        eventId,
        { seatCount }
      );

      if (
        currentOperation !== additionOperation.current
      ) {
        return;
      }

      if (
        typeof response?.message !== "string" ||
        !response.message.trim() ||
        response.event?.id !== eventId ||
        !Number.isSafeInteger(
          response.event.availableSeats
        ) ||
        response.event.availableSeats < 0 ||
        response.event.availableSeats > 2147483647
      ) {
        throw new Error(
          "Invalid seat addition response from the server."
        );
      }

      setAdditionEvent(null);
      setAdditionSuccess(response.message);

      setFetchState({ status: "loading" });
      loadEvents();
    } catch (error: unknown) {
      if (
        currentOperation !== additionOperation.current
      ) {
        return;
      }

      if (
        error instanceof ApiError &&
        error.status === 404
      ) {
        setAdditionEvent(null);
        setAdditionWarning(error.message);

        setFetchState({ status: "loading" });
        loadEvents();
      } else if (
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500 &&
        error.status !== 408
      ) {
        setAdditionError(error.message);
      } else {
        setAdditionUncertain(true);

        const detail =
          error instanceof Error
            ? error.message
            : "Unable to confirm seat addition.";

        setAdditionError(
          detail +
          " The seat addition outcome is uncertain. Close this dialog to refresh inventory before trying again."
        );
      }
    } finally {
      if (
        currentOperation === additionOperation.current
      ) {
        additionLock.current = false;
        setIsAddingSeats(false);
      }
    }
  }

  function handleRetry() {
    if (deletionLock.current || additionLock.current) {
      return;
    }

    setFetchState({ status: "loading" });
    loadEvents();
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Manage Events
          </h1>

          <p className="mt-1 text-sm text-slate-600">
            Create, edit, remove, and replenish seats for upcoming events.
          </p>
        </div>

        <Link
          to="/admin/events/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create Event
        </Link>
      </div>

      {additionSuccess && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
        >
          {additionSuccess}
        </div>
      )}

      {additionWarning && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800"
        >
          {additionWarning}
        </div>
      )}

      {deletionSuccess && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
        >
          {deletionSuccess}
        </div>
      )}

      {deletionWarning && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800"
        >
          {deletionWarning}
        </div>
      )}

      {fetchState.status === "loading" && (
        <div
          role="status"
          className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600"
        >
          Loading events...
        </div>
      )}

      {fetchState.status === "error" && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-5"
        >
          <p className="font-medium text-red-800">
            {deletionSuccess
              ? "Your deletion was successful, but we could not refresh the event list. Retry to update your events."
              : additionSuccess
                ? "Your seat addition was successful, but we could not refresh the event list. Retry to update your events."
                : fetchState.message}
          </p>

          <button
            type="button"
            onClick={handleRetry}
            className="mt-3 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            Retry
          </button>
        </div>
      )}

      {fetchState.status === "success" && (
        <>
          <EventSummary events={fetchState.events} />

          {fetchState.events.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <ShieldCheck
                  className="h-6 w-6"
                  aria-hidden="true"
                />
              </div>

              <h2 className="font-semibold text-slate-900">
                No upcoming events
              </h2>

              <p className="mt-2 text-sm text-slate-600">
                Use Create Event to add your first upcoming event.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {fetchState.events.map((event) => (
                <AdminEventCard
                  key={event.id}
                  event={event}
                  onDelete={handleOpenDelete}
                  onAddSeats={handleOpenAddSeats}
                />
              ))}
            </div>
          )}
        </>
      )}

      {additionEvent && (
        <AddSeatsDialog
          key={additionEvent.id}
          event={additionEvent}
          isSubmitting={isAddingSeats}
          confirmationDisabled={additionUncertain}
          error={additionError}
          onClose={handleCloseAddSeats}
          onConfirm={(seatCount) =>
            void handleConfirmAddSeats(seatCount)
          }
        />
      )}

      {selectedEvent && (
        <DeleteEventDialog
          key={selectedEvent.id}
          event={selectedEvent}
          isSubmitting={isDeleting}
          confirmationDisabled={uncertainOutcome}
          error={deletionError}
          onClose={handleCloseDelete}
          onConfirm={() => void handleConfirmDelete()}
        />
      )}
    </section>
  );
}

export function AdminEventsPage() {
  const { token } = useAuth();

  if (!token) {
    return null;
  }

  return <AdminDashboard key={token} token={token} />;
}
