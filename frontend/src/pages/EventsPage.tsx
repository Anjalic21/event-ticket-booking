import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  MapPin,
  RefreshCw,
  Ticket,
} from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { listUpcomingEvents, searchEvents } from "../events/events.api";
import { resolveEventVisuals } from "../events/eventVisuals";
import { ApiError } from "../api/client";
import { EventFilters } from "./EventFilters";
import BookingDialog from "../components/BookingDialog";
import { HeroBanner } from "../components/HeroBanner";
import { CategoryNavigation } from "../components/CategoryNavigation";
import { EventPoster } from "../components/EventPoster";
import { StatusBadge } from "../components/StatusBadge";
import { EventSkeletonGrid } from "../components/EventSkeletonGrid";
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

function formatDateBadge(iso: string): { month: string; day: string } | null {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return null;

  return {
    month: date
      .toLocaleString(undefined, { month: "short" })
      .toUpperCase(),
    day: String(date.getDate()),
  };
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
// EventCard — poster-first layout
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
  const visuals = resolveEventVisuals(event.category);
  const CategoryIcon = visuals.icon;
  const dateBadge = formatDateBadge(event.dateTime);

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-white shadow-[var(--shadow-card)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${visuals.borderAccentClassName}`}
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
            <CategoryIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{event.category}</span>
          </span>

          <StatusBadge
            status={soldOut ? "sold-out" : started ? "started" : "available"}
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

      {/* Card body */}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wide text-[var(--color-text-secondary)]">
            {event.eventCode}
          </p>
          <h3 className="font-display mt-1 break-words text-lg font-bold leading-snug text-[var(--color-text-primary)]">
            {event.name}
          </h3>
        </div>

        <div className="flex flex-col gap-2 text-sm text-[var(--color-text-secondary)]">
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

        {/* Price and seats */}
        <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs font-medium text-[var(--color-text-secondary)]">
              Price
            </p>
            <p
              className={`tabular-nums text-xl font-bold ${
                isFree
                  ? "text-[var(--color-status-success)]"
                  : "text-[var(--color-text-primary)]"
              }`}
            >
              {price}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-[var(--color-text-secondary)]">
              Seats left
            </p>
            <p
              className={`tabular-nums text-xl font-bold ${
                soldOut
                  ? "text-[var(--color-status-error)]"
                  : "text-[var(--color-text-primary)]"
              }`}
            >
              {event.availableSeats}
            </p>
          </div>
        </div>
      </div>

      {/* Card footer — booking control */}
      <div className="px-5 pb-5">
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
          className={`flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 motion-reduce:transition-none ${
            unavailable
              ? "cursor-not-allowed bg-slate-100 text-slate-400"
              : "bg-[var(--color-brand-primary)] text-white shadow-xs hover:bg-[var(--color-brand-primary-hover)]"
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
// DiscoverySectionHeader
// ---------------------------------------------------------------------------

function DiscoverySectionHeader({
  eventCount,
  showCount,
}: {
  eventCount: number;
  showCount: boolean;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-brand-primary)]">
          MAKE YOUR NEXT PLAN
        </p>
        <h2
          id="discover-events-heading"
          className="font-display mt-1 text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl"
        >
          Discover Upcoming Events
        </h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Find something worth experiencing.
        </p>
      </div>

      {showCount && (
        <p className="tabular-nums text-sm font-medium text-[var(--color-text-secondary)]">
          {eventCount} {eventCount === 1 ? "event" : "events"} found
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// EventsDashboard — session-scoped inner component
// ---------------------------------------------------------------------------

interface EventsDashboardProps {
  token: string;
}

function EventsDashboard({ token }: EventsDashboardProps) {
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
  const [appliedFilters, setAppliedFilters] =
    useState<FilterFormValues>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<FilterValidationErrors>({});
  const [submittedRequest, setSubmittedRequest] =
    useState<SubmittedRequest>({ type: "upcoming" });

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

  useEffect(() => {
    startRequest({ type: "upcoming" });

    return () => {
      fetchIdRef.current += 1;
      bookingOperationRef.current += 1;
      bookingLockRef.current = false;
    };
  }, [startRequest]);

  // -------------------------------------------------------------------------
  // Booking handlers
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
        setBookingError(err.message);
        return;
      }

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

  // -------------------------------------------------------------------------
  // Filter & category handlers
  // -------------------------------------------------------------------------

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
    setAppliedFilters(draftFilters);
    setSubmittedRequest(request);
    setFetchStatus({ status: "loading" });
    startRequest(request);
  }

  function handleCategorySelect(nextCategory: string): void {
    if (bookingLockRef.current) return;

    const currentAppliedCategory = appliedFilters.category.trim().toLowerCase();
    const normalizedNext = nextCategory.trim().toLowerCase();

    if (
      currentAppliedCategory === normalizedNext &&
      fetchStatus.status !== "error"
    ) {
      return;
    }

    const nextFilters: FilterFormValues = {
      ...appliedFilters,
      category: nextCategory,
    };

    const filters = buildFilters(nextFilters);
    const request: SubmittedRequest =
      filters === null
        ? { type: "upcoming" }
        : { type: "search", filters };

    handleCloseBooking();
    setFormErrors({});
    setDraftFilters(nextFilters);
    setAppliedFilters(nextFilters);
    setSubmittedRequest(request);
    setFetchStatus({ status: "loading" });
    startRequest(request);
  }

  function handleClear(): void {
    if (bookingLockRef.current) return;

    handleCloseBooking();
    setDraftFilters(EMPTY_FORM);
    setAppliedFilters(EMPTY_FORM);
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

  const count =
    fetchStatus.status === "success" ? fetchStatus.events.length : 0;
  const isSearch = submittedRequest.type === "search";

  return (
    <div className="space-y-8">
      <HeroBanner onExploreClick={handleExploreEvents} />

      <EventFilters
        values={draftFilters}
        appliedValues={appliedFilters}
        errors={formErrors}
        onChange={handleFieldChange}
        onSubmit={handleSubmit}
        onClear={handleClear}
      />

      <CategoryNavigation
        selectedCategory={appliedFilters.category}
        disabled={isBooking}
        onSelectCategory={handleCategorySelect}
      />

      <section
        id="discover-events"
        ref={eventsSectionRef}
        tabIndex={-1}
        aria-labelledby="discover-events-heading"
        className="scroll-mt-24 space-y-6 outline-none"
      >
        <DiscoverySectionHeader
          eventCount={count}
          showCount={fetchStatus.status === "success" && count > 0}
        />

        {bookingSuccess && (
          <div
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
          >
            {bookingSuccess}
          </div>
        )}

        {bookingWarning && (
          <div
            role="alert"
            className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800"
          >
            {bookingWarning}
          </div>
        )}

        {fetchStatus.status === "loading" && <EventSkeletonGrid count={6} />}

        {fetchStatus.status === "error" && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-xs"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-status-error)]"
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
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--color-status-error)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 motion-reduce:transition-none"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry
              </button>
            </div>
          </div>
        )}

        {fetchStatus.status === "success" && count === 0 && (
          <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-white p-10 text-center shadow-[var(--shadow-card)]">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#6D28D9]/10 text-[var(--color-brand-primary)]">
              <CalendarDays className="h-6 w-6" aria-hidden="true" />
            </div>
            {isSearch ? (
              <>
                <h3 className="font-display text-base font-semibold text-[var(--color-text-primary)]">
                  No results found
                </h3>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  Try adjusting your filters or clearing them to broaden your
                  search.
                </p>
              </>
            ) : (
              <>
                <h3 className="font-display text-base font-semibold text-[var(--color-text-primary)]">
                  Nothing scheduled yet
                </h3>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  No upcoming events at the moment. Check back soon.
                </p>
              </>
            )}
          </div>
        )}

        {fetchStatus.status === "success" && count > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {fetchStatus.events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onBook={handleOpenBooking}
              />
            ))}
          </div>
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
// ---------------------------------------------------------------------------

export function EventsPage() {
  const { token } = useAuth();

  if (!token) {
    return null;
  }

  return <EventsDashboard key={token} token={token} />;
}
