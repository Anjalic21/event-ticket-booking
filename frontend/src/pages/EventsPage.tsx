import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  MapPin,
  RefreshCw,
  Tag,
  Ticket,
} from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { listUpcomingEvents } from "../events/events.api";
import { ApiError } from "../api/client";
import type { Event } from "../types/event";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatPrice(raw: string): string {
  const num = parseFloat(raw);
  if (isNaN(num)) return raw;
  return num.toFixed(2);
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isStarted(dateTime: string): boolean {
  return new Date(dateTime) <= new Date();
}

// ---------------------------------------------------------------------------
// EventCard
// ---------------------------------------------------------------------------

interface EventCardProps {
  event: Event;
}

function EventCard({ event }: EventCardProps) {
  const soldOut = event.availableSeats === 0;
  const started = isStarted(event.dateTime);
  const unavailable = soldOut || started;
  const price = formatPrice(event.ticketPrice);
  const isFree = parseFloat(event.ticketPrice) === 0;

  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-sm">
      {/* Card header */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold text-slate-900">
            {event.name}
          </h2>
          <p className="mt-0.5 text-xs font-medium text-slate-400">
            {event.eventCode}
          </p>
        </div>

        {soldOut ? (
          <span className="shrink-0 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-600">
            Sold Out
          </span>
        ) : started ? (
          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-500">
            Started
          </span>
        ) : (
          <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-600">
            Available
          </span>
        )}
      </div>

      {/* Card body */}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex flex-col gap-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Tag className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{event.category}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="truncate">{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span>{formatDateTime(event.dateTime)}</span>
          </div>
        </div>

        {/* Price and seats */}
        <div className="mt-auto flex items-end justify-between pt-3">
          <div>
            <p className="text-xs text-slate-400">Price</p>
            <p
              className={`text-lg font-bold ${
                isFree ? "text-emerald-600" : "text-slate-900"
              }`}
            >
              {price}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400">Seats left</p>
            <p
              className={`text-lg font-bold ${
                soldOut ? "text-red-500" : "text-slate-900"
              }`}
            >
              {event.availableSeats}
            </p>
          </div>
        </div>
      </div>

      {/* Card footer — booking control (disabled placeholder until Milestone 4) */}
      <div className="border-t border-slate-100 p-4">
        <button
          type="button"
          disabled
          aria-label={
            soldOut
              ? `Book tickets — ${event.name} (sold out)`
              : started
              ? `Book tickets — ${event.name} (event has started)`
              : `Book tickets — ${event.name} (coming soon)`
          }
          className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
            unavailable
              ? "cursor-not-allowed bg-slate-100 text-slate-400"
              : "cursor-not-allowed bg-indigo-100 text-indigo-400"
          }`}
        >
          <Ticket className="h-4 w-4" aria-hidden="true" />
          <span>
            {soldOut
              ? "Unavailable"
              : started
              ? "Event Started"
              : "Book Tickets"}
          </span>
        </button>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// EventsPage
// ---------------------------------------------------------------------------

type FetchState =
  | { status: "loading" }
  | { status: "success"; events: Event[] }
  | { status: "error"; message: string };

function runFetch(
  token: string,
  fetchIdRef: React.MutableRefObject<number>,
  setFetchState: React.Dispatch<React.SetStateAction<FetchState>>
): void {
  const fetchId = ++fetchIdRef.current;

  setFetchState({ status: "loading" });

  listUpcomingEvents(token).then(
    (data) => {
      if (fetchIdRef.current !== fetchId) return;
      setFetchState({ status: "success", events: data.events });
    },
    (err: unknown) => {
      if (fetchIdRef.current !== fetchId) return;
      const message =
        err instanceof ApiError ? err.message : "Unable to retrieve events";
      setFetchState({ status: "error", message });
    }
  );
}

export function EventsPage() {
  const { token } = useAuth();
  const [fetchState, setFetchState] = useState<FetchState>({
    status: "loading",
  });
  const fetchIdRef = useRef(0);

  useEffect(() => {
    if (!token) return;

    runFetch(token, fetchIdRef, setFetchState);

    return () => {
      fetchIdRef.current += 1;
    };
  }, [token]);

  const handleRetry = () => {
    if (token) runFetch(token, fetchIdRef, setFetchState);
  };

  // -------------------------------------------------------------------------
  // Loading
  // -------------------------------------------------------------------------
  if (fetchState.status === "loading") {
    return (
      <section className="space-y-6">
        <PageHeader />
        <div
          role="status"
          className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white p-12 shadow-xs"
        >
          <div className="flex flex-col items-center gap-3 text-slate-500">
            <RefreshCw
              className="h-6 w-6 animate-spin text-indigo-500"
              aria-hidden="true"
            />
            <p className="text-sm font-medium">Loading events…</p>
          </div>
        </div>
      </section>
    );
  }

  // -------------------------------------------------------------------------
  // Error
  // -------------------------------------------------------------------------
  if (fetchState.status === "error") {
    return (
      <section className="space-y-6">
        <PageHeader />
        <div
          role="alert"
          className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-xs"
        >
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-red-500"
              aria-hidden="true"
            />
            <div className="flex-1">
              <p className="text-sm font-semibold text-red-800">
                {fetchState.message}
              </p>
              <p className="mt-1 text-sm text-red-600">
                Check your connection and try again.
              </p>
            </div>
          </div>
          <div className="mt-4">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </button>
          </div>
        </div>
      </section>
    );
  }

  // -------------------------------------------------------------------------
  // Success — empty
  // -------------------------------------------------------------------------
  if (fetchState.events.length === 0) {
    return (
      <section className="space-y-6">
        <PageHeader />
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <CalendarDays className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">
            Nothing scheduled yet
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            No upcoming events at the moment. Check back soon.
          </p>
        </div>
      </section>
    );
  }

  // -------------------------------------------------------------------------
  // Success — events grid
  // -------------------------------------------------------------------------
  return (
    <section className="space-y-6">
      <PageHeader />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {fetchState.events.map((event) => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// PageHeader — shared across all states
// ---------------------------------------------------------------------------

function PageHeader() {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
        Upcoming Events
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Discover upcoming events and reserve your tickets.
      </p>
    </div>
  );
}
