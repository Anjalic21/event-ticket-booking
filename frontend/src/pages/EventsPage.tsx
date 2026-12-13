import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  MapPin,
  RefreshCw,
  Tag,
  Ticket,
} from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { listUpcomingEvents, searchEvents } from "../events/events.api";
import { ApiError } from "../api/client";
import { EventFilters } from "./EventFilters";
import BookingDialog from "../components/BookingDialog";
import { HeroBanner } from "../components/HeroBanner";
import { bookEvent } from "../bookings/bookings.api";
import { validateBooking } from "../bookings/bookingValidation";
import {
  buildFilters,
  validateFilters,
  type FilterFormValues,
  type FilterValidationErrors,
} from "./eventFilterValidation";
import type { Event, EventSearchFilters } from "../types/event";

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

const EMPTY_FORM: FilterFormValues = {
  name: "",
  venue: "",
  category: "",
  startDate: "",
  endDate: "",
  minPrice: "",
  maxPrice: "",
};

// ---------------------------------------------------------------------------
// EventCard
// ---------------------------------------------------------------------------

interface EventCardProps {
  event: Event;
  onBook: (event: Event) => void;
}

function EventCard({ event, onBook }: EventCardProps) {
  const soldOut = event.availableSeats <= 0;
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

      {/* Card footer — booking control */}
      <div className="border-t border-slate-100 p-4">
        <button
          type="button"
          disabled={unavailable}
          onClick={() => onBook(event)}
          aria-label={
            soldOut
              ? `Book tickets — ${event.name} (sold out)`
              : started
              ? `Book tickets — ${event.name} (event has started)`
              : `Book tickets — ${event.name}`
          }
          className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
            unavailable
              ? "cursor-not-allowed bg-slate-100 text-slate-400"
              : "bg-indigo-600 text-white hover:bg-indigo-700"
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
// Request types
// ---------------------------------------------------------------------------

type SubmittedRequest =
  | { type: "upcoming" }
  | { type: "search"; filters: EventSearchFilters };

type FetchStatus =
  | { status: "loading" }
  | { status: "success"; events: Event[] }
  | { status: "error"; message: string };

// ---------------------------------------------------------------------------
// PageHeader — shared across all states
// ---------------------------------------------------------------------------

function PageHeader() {
  return (
    <div>
      <h2
        id="discover-events-heading"
        className="font-display text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl"
      >
        Discover Upcoming Events
      </h2>
      <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
        Discover upcoming events and reserve your tickets.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// EventsDashboard — session-scoped inner component
//
// Keyed by token in EventsPage. When the token changes React unmounts this
// component entirely and mounts a fresh instance, resetting all state to its
// initial values without any setState calls inside an effect.
// ---------------------------------------------------------------------------

interface EventsDashboardProps {
  token: string;
}

function EventsDashboard({ token }: EventsDashboardProps) {
  // Race-safety counter — incremented before every new request and in cleanup
  const fetchIdRef = useRef(0);
  const bookingLockRef = useRef(false);
  const bookingOperationRef = useRef(0);
  const eventsSectionRef = useRef<HTMLElement>(null);

  const [isBooking, setIsBooking] = useState(false);

  const [bookingSuccess, setBookingSuccess] =
    useState<string | null>(null);

  const [selectedEvent, setSelectedEvent] =
    useState<Event | null>(null);

  const [bookingError, setBookingError] =
    useState<string | null>(null);

  const [bookingWarning, setBookingWarning] =
    useState<string | null>(null);

  const [uncertainOutcome, setUncertainOutcome] =
    useState(false);

  const [fetchStatus, setFetchStatus] = useState<FetchStatus>({
    status: "loading",
  });
  const [draftFilters, setDraftFilters] = useState<FilterFormValues>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<FilterValidationErrors>({});
  // Initialised to the upcoming request because the dashboard always starts
  // with an upcoming-events load. The effect only calls executeRequest.
  const [submittedRequest, setSubmittedRequest] =
    useState<SubmittedRequest>({ type: "upcoming" });

  // -------------------------------------------------------------------------
  // startRequest — fires the API call and wires up the async callbacks.
  //
  // This function contains NO synchronous setState calls. It only reads
  // fetchIdRef and calls setState inside the asynchronous .then() callbacks.
  // This makes it safe to call from a useEffect body without triggering the
  // react-hooks/set-state-in-effect lint rule.
  //
  // Callers that need to show a loading indicator synchronously (Apply Filters,
  // Clear Filters, Retry) must call setFetchStatus({ status: "loading" })
  // themselves before calling startRequest. The initial mount does not need
  // to do this because fetchStatus is already initialised to "loading".
  // -------------------------------------------------------------------------
  const startRequest = useCallback(
    (request: SubmittedRequest): void => {
      const fetchId = ++fetchIdRef.current;

      const promise =
        request.type === "upcoming"
          ? listUpcomingEvents(token)
          : searchEvents(token, request.filters);

      promise.then(
        (data) => {
          if (fetchIdRef.current !== fetchId) return;
          setFetchStatus({ status: "success", events: data.events });
        },
        (err: unknown) => {
          if (fetchIdRef.current !== fetchId) return;
          const message =
            err instanceof ApiError ? err.message : "Unable to retrieve events";
          setFetchStatus({ status: "error", message });
        }
      );
    },
    [token]
  );

  // -------------------------------------------------------------------------
  // Initial load
  //
  // Runs once when this component mounts (once per authenticated session,
  // because EventsPage keys EventsDashboard by token). fetchStatus is already
  // initialised to { status: "loading" }, so no setState call is needed here.
  // startRequest contains no synchronous setState calls, satisfying the
  // react-hooks/set-state-in-effect rule.
  // -------------------------------------------------------------------------
  useEffect(() => {
    startRequest({ type: "upcoming" });

    return () => {
      fetchIdRef.current += 1;
      bookingOperationRef.current += 1;
      bookingLockRef.current = false;
    };
  }, [startRequest]);

  // -------------------------------------------------------------------------
  // Handlers
  // -------------------------------------------------------------------------

  function handleOpenBooking(event: Event): void {
    if (bookingLockRef.current) return;

    const eventTime = new Date(event.dateTime).getTime();

    if (
      event.availableSeats <= 0 ||
      !Number.isFinite(eventTime) ||
      eventTime <= Date.now()
    ) {
      return;
    }

    setBookingError(null);
    setBookingSuccess(null);
    setBookingWarning(null);
    setUncertainOutcome(false);
    setSelectedEvent(event);
  }

  function handleCloseBooking(): void {
    if (bookingLockRef.current) return;

    if (uncertainOutcome) {
      setBookingWarning(bookingError);
    }

    setSelectedEvent(null);
    setBookingError(null);
    setUncertainOutcome(false);
  }

  async function handleConfirmBooking(
    ticketCount: number
  ): Promise<void> {
    if (
      !selectedEvent ||
      bookingLockRef.current ||
      uncertainOutcome
    ) {
      return;
    }

    const event = selectedEvent;
    const eventTime = new Date(event.dateTime).getTime();

    if (
      !Number.isFinite(eventTime) ||
      eventTime <= Date.now()
    ) {
      setBookingError("This event has already started.");
      return;
    }

    const validation = validateBooking(
      String(ticketCount),
      event.availableSeats,
      event.ticketPrice
    );

    if (
      validation.error !== null ||
      validation.ticketCount === null
    ) {
      setBookingError(
        validation.error ?? "Invalid ticket quantity."
      );
      return;
    }

    bookingLockRef.current = true;
    const operationId = ++bookingOperationRef.current;

    setIsBooking(true);
    setBookingError(null);
    setBookingSuccess(null);
    setBookingWarning(null);

    try {
      const response = await bookEvent(
        token,
        event.id,
        { ticketCount: validation.ticketCount }
      );

      if (bookingOperationRef.current !== operationId) {
        return;
      }

      setSelectedEvent(null);
      setBookingSuccess(response.message);

      setFetchStatus({ status: "loading" });
      startRequest(submittedRequest);
    } catch (err: unknown) {
      if (bookingOperationRef.current !== operationId) {
        return;
      }

      if (
        err instanceof ApiError &&
        (err.status === 404 || err.status === 409)
      ) {
        // The event snapshot is no longer reliable.
        // Refresh the applied request without repeating the booking.
        setSelectedEvent(null);
        setBookingError(null);
        setBookingWarning(err.message);

        setFetchStatus({ status: "loading" });
        startRequest(submittedRequest);
        return;
      }

      if (
        err instanceof ApiError &&
        err.status >= 400 &&
        err.status < 500 &&
        err.status !== 408
      ) {
        // A definite rejection: allow the user to correct the request.
        setBookingError(err.message);
        return;
      }

      // A network failure, server error or invalid successful response
      // does not reliably establish whether the booking was created.
      setUncertainOutcome(true);

      const detail =
        err instanceof ApiError
          ? err.message
          : "Unable to confirm booking.";

      setBookingError(
        `${detail} The booking outcome is uncertain. Please check your bookings before trying again.`
      );
    } finally {
      if (bookingOperationRef.current === operationId) {
        bookingLockRef.current = false;
        setIsBooking(false);
      }
    }
  }

  function handleFieldChange(field: keyof FilterFormValues, value: string): void {
    setDraftFilters((prev) => ({ ...prev, [field]: value }));
    if (Object.keys(formErrors).length > 0) {
      setFormErrors({});
    }
  }

  function handleSubmit(): void {
    if (bookingLockRef.current) return;

    const errors = validateFilters(draftFilters);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});

    const filters = buildFilters(draftFilters);
    const request: SubmittedRequest =
      filters === null
        ? { type: "upcoming" }
        : { type: "search", filters };

    handleCloseBooking();
    setSubmittedRequest(request);
    setFetchStatus({ status: "loading" });
    startRequest(request);
  }

  function handleClear(): void {
    if (bookingLockRef.current) return;

    handleCloseBooking();
    setDraftFilters(EMPTY_FORM);
    setFormErrors({});

    const upcomingRequest: SubmittedRequest = { type: "upcoming" };
    setSubmittedRequest(upcomingRequest);
    setFetchStatus({ status: "loading" });
    startRequest(upcomingRequest);
  }

  function handleRetry(): void {
    if (bookingLockRef.current) return;

    setFetchStatus({ status: "loading" });
    startRequest(submittedRequest);
  }

  function handleExploreEvents(): void {
    const target = eventsSectionRef.current;
    if (!target) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (typeof target.scrollIntoView === "function") {
      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }

    target.focus({ preventScroll: true });
  }

  // -------------------------------------------------------------------------
  // Render helpers
  // -------------------------------------------------------------------------

  const filterPanel = (
    <EventFilters
      values={draftFilters}
      errors={formErrors}
      onChange={handleFieldChange}
      onSubmit={handleSubmit}
      onClear={handleClear}
    />
  );

  const bookingNotice = bookingSuccess && (
    <div
      role="status"
      className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
    >
      {bookingSuccess}
    </div>
  );

  const bookingWarningNotice = bookingWarning && (
    <div
      role="alert"
      className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800"
    >
      {bookingWarning}
    </div>
  );

  const count =
    fetchStatus.status === "success" ? fetchStatus.events.length : 0;
  const isSearch = submittedRequest?.type === "search";

  return (
    <div className="space-y-8">
      <HeroBanner onExploreClick={handleExploreEvents} />

      <section
        id="discover-events"
        ref={eventsSectionRef}
        tabIndex={-1}
        aria-labelledby="discover-events-heading"
        className="scroll-mt-24 space-y-6 outline-none"
      >
        <PageHeader />
        {bookingNotice}
        {bookingWarningNotice}
        {filterPanel}

        {fetchStatus.status === "loading" && (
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
        )}

        {fetchStatus.status === "error" && (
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
                  {bookingSuccess
                    ? "Your booking was successful, but we could not refresh event availability. Retry to update the event list without making another booking."
                    : fetchStatus.message}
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
        )}

        {fetchStatus.status === "success" && count === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <CalendarDays className="h-6 w-6" aria-hidden="true" />
            </div>
            {isSearch ? (
              <>
                <h2 className="text-base font-semibold text-slate-900">
                  No results found
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Try adjusting your filters or clearing them to broaden your search.
                </p>
              </>
            ) : (
              <>
                <h2 className="text-base font-semibold text-slate-900">
                  Nothing scheduled yet
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  No upcoming events at the moment. Check back soon.
                </p>
              </>
            )}
          </div>
        )}

        {fetchStatus.status === "success" && count > 0 && (
          <>
            {isSearch && (
              <p className="text-sm text-slate-500">
                {count} {count === 1 ? "event" : "events"} found
              </p>
            )}
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {fetchStatus.events.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onBook={handleOpenBooking}
                />
              ))}
            </div>
          </>
        )}
      </section>

      {selectedEvent && (
        <BookingDialog
          key={selectedEvent.id}
          event={selectedEvent}
          isSubmitting={isBooking}
          confirmationDisabled={uncertainOutcome}
          error={bookingError}
          onClose={handleCloseBooking}
          onConfirm={handleConfirmBooking}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// EventsPage — public export
//
// Reads the authenticated token and renders EventsDashboard keyed by it.
// Changing the token causes React to unmount the old dashboard and mount a
// fresh one, resetting all session-specific state through component identity.
// ---------------------------------------------------------------------------

export function EventsPage() {
  const { token } = useAuth();

  if (!token) {
    return null;
  }

  return <EventsDashboard key={token} token={token} />;
}
