import AddSeatsDialog from "../components/AddSeatsDialog";
import { validateAddSeats } from "../events/addSeatsValidation";
import DeleteEventDialog from "../components/DeleteEventDialog";
import { EventPoster } from "../components/EventPoster";
import { StatusBadge } from "../components/StatusBadge";
import { resolveEventVisuals } from "../events/eventVisuals";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Trash2,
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

function formatDateBadge(iso: string): { month: string; day: string } | null {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) {
    return null;
  }

  return {
    month: date
      .toLocaleString(undefined, { month: "short" })
      .toUpperCase(),
    day: String(date.getDate()),
  };
}

function AdminEventsSkeletonGrid() {
  return (
    <div className="space-y-6">
      <div
        role="status"
        className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-secondary)]"
      >
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--color-brand-primary)] motion-reduce:animate-none"
        />
        <span>Loading events...</span>
      </div>

      <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="flex items-center justify-between rounded-2xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-card)]"
          >
            <div className="space-y-2.5">
              <div className="h-3.5 w-28 animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none" />
              <div className="h-7 w-14 animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none" />
            </div>
            <div className="h-11 w-11 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />
          </div>
        ))}
      </div>

      <div aria-hidden="true" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="flex flex-col overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-white shadow-[var(--shadow-card)]"
          >
            <div className="aspect-[3/2] w-full animate-pulse bg-slate-200 motion-reduce:animate-none" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-20 animate-pulse rounded-md bg-slate-100 motion-reduce:animate-none" />
              <div className="h-5 w-2/3 animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none" />
              <div className="h-16 w-full animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />
              <div className="grid grid-cols-3 gap-2 pt-2">
                <div className="h-11 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />
                <div className="h-11 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />
                <div className="h-11 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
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
    {
      label: "Total events",
      value: events.length,
      valueClass: "text-[var(--color-text-primary)]",
      iconWrapClass: "bg-[#6D28D9]/10 text-[var(--color-brand-primary)]",
      Icon: Calendar,
    },
    {
      label: "Available seats",
      value: availableSeats,
      valueClass: "text-[var(--color-status-success)]",
      iconWrapClass: "bg-emerald-50 text-[var(--color-status-success)]",
      Icon: Ticket,
    },
    {
      label: "Sold out events",
      value: soldOutEvents,
      valueClass:
        soldOutEvents > 0
          ? "text-[var(--color-status-warning)]"
          : "text-[var(--color-text-secondary)]",
      iconWrapClass: "bg-amber-50 text-[var(--color-status-warning)]",
      Icon: AlertCircle,
    },
  ];

  return (
    <section
      aria-label="Event summary"
      className="grid grid-cols-1 gap-4 sm:grid-cols-3"
    >
      {statistics.map((stat) => {
        const StatIcon = stat.Icon;

        return (
          <div
            key={stat.label}
            className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-card)]"
          >
            <div>
              <p className="text-sm font-medium text-[var(--color-text-secondary)]">
                {stat.label}
              </p>
              <p
                className={`mt-1.5 font-display text-3xl font-extrabold tabular-nums ${stat.valueClass}`}
              >
                {stat.value}
              </p>
            </div>

            <div
              aria-hidden="true"
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.iconWrapClass}`}
            >
              <StatIcon className="h-5 w-5" />
            </div>
          </div>
        );
      })}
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
  const visuals = resolveEventVisuals(event.category);
  const CategoryIcon = visuals.icon;
  const dateBadge = formatDateBadge(event.dateTime);

  return (
    <article
      aria-label={event.name}
      className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${visuals.borderAccentClassName}`}
    >
      <EventPoster
        category={event.category}
        decorative
        aspectRatio="card"
        zoomOnHover
      >
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2">
          <span
            className={`inline-flex max-w-[60%] items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-xs ${visuals.badgeClassName}`}
          >
            <CategoryIcon
              className="h-3.5 w-3.5 shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">{event.category}</span>
          </span>

          <StatusBadge
            status={soldOut ? "sold-out" : "available"}
            className="shrink-0 shadow-xs"
          />
        </div>

        {dateBadge && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 z-10 flex min-w-[48px] flex-col items-center rounded-xl bg-white/95 px-2.5 py-1.5 text-center shadow-sm backdrop-blur-xs"
          >
            <span className="text-[10px] font-bold tracking-wider text-[var(--color-brand-primary)]">
              {dateBadge.month}
            </span>
            <span className="font-display text-base font-extrabold leading-tight text-[var(--color-text-primary)] tabular-nums">
              {dateBadge.day}
            </span>
          </div>
        )}
      </EventPoster>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="min-w-0">
          <p className="break-words font-mono text-xs font-semibold tracking-wide text-[var(--color-text-secondary)]">
            {event.eventCode}
          </p>

          <h2 className="font-display mt-1 break-words text-lg font-bold leading-snug text-[var(--color-text-primary)]">
            {event.name}
          </h2>
        </div>

        <div className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)]">
          <div className="flex items-start gap-2">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-brand-secondary)]"
              aria-hidden="true"
            />
            <span className="break-words">{event.venue}</span>
          </div>

          <div className="flex items-start gap-2">
            <CalendarDays
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-brand-secondary)]"
              aria-hidden="true"
            />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-light)] p-4">
          <div className="min-w-0">
            <dt className="text-xs font-medium text-[var(--color-text-secondary)]">
              Ticket price
            </dt>
            <dd className="mt-1 break-words font-display text-lg font-bold text-[var(--color-text-primary)] tabular-nums">
              {formatPrice(event.ticketPrice)}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-xs font-medium text-[var(--color-text-secondary)]">
              Available seats
            </dt>
            <dd
              className={`mt-1 break-words font-display text-lg font-bold tabular-nums ${
                soldOut
                  ? "text-[var(--color-status-error)]"
                  : "text-[var(--color-text-primary)]"
              }`}
            >
              {event.availableSeats}
            </dd>
          </div>
        </dl>

        <div className="mt-auto grid grid-cols-1 gap-2.5 pt-5 sm:grid-cols-3">
          <Link
            to={`/admin/events/${encodeURIComponent(event.id)}/edit`}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#6D28D9]/30 bg-white px-3 py-2.5 text-sm font-semibold text-[var(--color-brand-primary)] transition-colors hover:bg-[#6D28D9]/5 focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] motion-reduce:transition-none"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            <span>Edit</span>
          </Link>

          <button
            type="button"
            onClick={() => onAddSeats(event)}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2.5 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 focus:outline-none focus:ring-2 focus:ring-emerald-600 motion-reduce:transition-none"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Seats</span>
          </button>

          <button
            type="button"
            onClick={() => onDelete(event)}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-600 motion-reduce:transition-none"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Delete</span>
          </button>
        </div>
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
    <section className="space-y-8">
      <header className="relative overflow-hidden rounded-2xl border border-[#2D2546] bg-[var(--color-surface-dark)] p-6 text-white shadow-lg sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,0.28),transparent_55%)]"
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.16em]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-white">
                <ShieldCheck
                  className="h-3.5 w-3.5 text-[#EC4899]"
                  aria-hidden="true"
                />
                <span>Eventora Studio</span>
              </span>
              <span className="text-[var(--color-text-muted-on-dark)]">
                Administrator workspace
              </span>
            </div>

            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Manage Events
            </h1>

            <p className="max-w-2xl text-sm text-[var(--color-text-muted-on-dark)] sm:text-base">
              Create, edit, remove, and replenish seats for upcoming events.
            </p>
          </div>

          <Link
            to="/admin/events/new"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--color-brand-primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[var(--color-brand-primary-hover)] focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[var(--color-surface-dark)] motion-reduce:transition-none"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Event</span>
          </Link>
        </div>
      </header>

      {additionSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-status-success)]"
            aria-hidden="true"
          />
          <span>{additionSuccess}</span>
        </div>
      )}

      {additionWarning && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-status-warning)]"
            aria-hidden="true"
          />
          <span>{additionWarning}</span>
        </div>
      )}

      {deletionSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-status-success)]"
            aria-hidden="true"
          />
          <span>{deletionSuccess}</span>
        </div>
      )}

      {deletionWarning && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-status-warning)]"
            aria-hidden="true"
          />
          <span>{deletionWarning}</span>
        </div>
      )}

      {fetchState.status === "loading" && <AdminEventsSkeletonGrid />}

      {fetchState.status === "error" && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-status-error)]"
              aria-hidden="true"
            />
            <p className="font-semibold text-red-800">
              {deletionSuccess
                ? "Your deletion was successful, but we could not refresh the event list. Retry to update your events."
                : additionSuccess
                  ? "Your seat addition was successful, but we could not refresh the event list. Retry to update your events."
                  : fetchState.message}
            </p>
          </div>

          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500 motion-reduce:transition-none"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {fetchState.status === "success" && (
        <>
          <EventSummary events={fetchState.events} />

          {fetchState.events.length === 0 ? (
            <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-white p-10 text-center shadow-[var(--shadow-card)]">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6D28D9]/10 text-[var(--color-brand-primary)]">
                <ShieldCheck
                  className="h-7 w-7"
                  aria-hidden="true"
                />
              </div>

              <h2 className="font-display text-lg font-bold text-[var(--color-text-primary)]">
                No upcoming events
              </h2>

              <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
                Use Create Event to add your first upcoming event.
              </p>

              <div className="mt-6">
                <Link
                  to="/admin/events/new"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--color-brand-primary)] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-brand-primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 motion-reduce:transition-none"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Create Your First Event</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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
