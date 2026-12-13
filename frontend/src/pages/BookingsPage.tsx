import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  CalendarDays,
  MapPin,
  TicketCheck,
} from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import { listMyBookings } from "../bookings/bookings.api";

import type {
  BookingWithEvent,
} from "../types/booking";

type FetchStatus =
  | { type: "loading" }
  | { type: "error"; message: string }
  | { type: "success"; bookings: BookingWithEvent[] };

function formatPrice(price: string): string {
  const value = Number(price);

  return Number.isFinite(value)
    ? value.toFixed(2)
    : price;
}

function formatDateTime(value: string): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getCancellationEligibility(
  booking: BookingWithEvent,
  currentTime: number
): string {
  if (booking.status === "CANCELLED") {
    return "Booking already cancelled";
  }

  const eventTime = new Date(
    booking.event.dateTime
  ).getTime();

  if (!Number.isFinite(eventTime)) {
    return "Cancellation unavailable";
  }

  if (eventTime <= currentTime) {
    return "Event has already started";
  }

  return "Eligible for cancellation";
}

interface BookingCardProps {
  booking: BookingWithEvent;
  currentTime: number;
}

function BookingCard({
  booking,
  currentTime,
}: BookingCardProps) {
  const isCancelled =
    booking.status === "CANCELLED";

  const eligibility =
    getCancellationEligibility(
      booking,
      currentTime
    );

  return (
    <article
      aria-label={booking.event.name}
      className="flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{booking.event.category}</span>
            <span aria-hidden="true">·</span>
            <span className="break-all">
              {booking.event.eventCode}
            </span>
          </div>

          <h2 className="break-words text-lg font-semibold text-slate-900">
            {booking.event.name}
          </h2>
        </div>

        <span
          className={
            isCancelled
              ? "rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600"
              : "rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700"
          }
        >
          {isCancelled ? "Cancelled" : "Confirmed"}
        </span>
      </div>

      <div className="mt-4 space-y-3 text-sm text-slate-600">
        <div className="flex items-start gap-2">
          <MapPin
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />

          <span className="break-words">
            {booking.event.venue}
          </span>
        </div>

        <div className="flex items-start gap-2">
          <CalendarDays
            className="mt-0.5 h-4 w-4 shrink-0"
            aria-hidden="true"
          />

          <span>
            {formatDateTime(booking.event.dateTime)}
          </span>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
        <div>
          <dt className="text-xs text-slate-500">
            Tickets booked
          </dt>

          <dd className="mt-1 text-lg font-semibold text-slate-900">
            {booking.ticketCount}
          </dd>
        </div>

        <div className="min-w-0">
          <dt className="text-xs text-slate-500">
            Total price
          </dt>

          <dd className="mt-1 break-words text-lg font-semibold text-slate-900">
            {formatPrice(booking.totalPrice)}
          </dd>
        </div>
      </dl>

      <p className="mt-4 text-xs text-slate-500">
        Booked on {formatDateTime(booking.bookedAt)}
      </p>

      <div className="mt-auto pt-5">
        <p className="rounded-lg bg-slate-50 px-3 py-3 text-center text-sm text-slate-600">
          {eligibility}
        </p>
      </div>
    </article>
  );
}

function BookingsDashboard({
  token,
}: {
  token: string;
}) {
  const requestIdRef = useRef(0);

  const [fetchStatus, setFetchStatus] =
    useState<FetchStatus>({
      type: "loading",
    });

  const [currentTime, setCurrentTime] =
    useState(() => Date.now());

  const loadBookings = useCallback(() => {
    const requestId = ++requestIdRef.current;

    void listMyBookings(token)
      .then((response) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        if (!Array.isArray(response?.bookings)) {
          setFetchStatus({
            type: "error",
            message: "Invalid booking history response",
          });

          return;
        }

        setFetchStatus({
          type: "success",
          bookings: response.bookings,
        });
      })
      .catch((error: unknown) => {
        if (requestId !== requestIdRef.current) {
          return;
        }

        setFetchStatus({
          type: "error",
          message:
            error instanceof ApiError
              ? error.message
              : "Unable to retrieve bookings. Please try again.",
        });
      });
  }, [token]);

  useEffect(() => {
    loadBookings();

    return () => {
      requestIdRef.current += 1;
    };
  }, [loadBookings]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  function handleRetry() {
    setFetchStatus({ type: "loading" });

    loadBookings();
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          My Bookings
        </h1>

        <p className="mt-1 text-sm text-slate-600">
          Review your ticket reservations and manage upcoming bookings.
        </p>
      </div>

      {fetchStatus.type === "loading" && (
        <div
          role="status"
          className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600"
        >
          Loading your bookings...
        </div>
      )}

      {fetchStatus.type === "error" && (
        <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
          <p
            role="alert"
            className="text-sm font-medium text-red-700"
          >
            {fetchStatus.message}
          </p>

          <button
            type="button"
            onClick={handleRetry}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Retry
          </button>
        </div>
      )}

      {fetchStatus.type === "success" &&
        fetchStatus.bookings.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <TicketCheck
                className="h-6 w-6"
                aria-hidden="true"
              />
            </div>

            <h2 className="font-semibold text-slate-900">
              No bookings yet
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              Explore upcoming events and book tickets to see your reservations here.
            </p>
          </div>
        )}

      {fetchStatus.type === "success" &&
        fetchStatus.bookings.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                {
                  label: "Total bookings",
                  count: fetchStatus.bookings.length,
                  color: "text-slate-900",
                },
                {
                  label: "Confirmed bookings",
                  count: fetchStatus.bookings.filter(
                    (booking) =>
                      booking.status === "CONFIRMED"
                  ).length,
                  color: "text-emerald-700",
                },
                {
                  label: "Cancelled bookings",
                  count: fetchStatus.bookings.filter(
                    (booking) =>
                      booking.status === "CANCELLED"
                  ).length,
                  color: "text-slate-600",
                },
              ].map((summary) => (
                <div
                  key={summary.label}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <p className="text-sm text-slate-500">
                    {summary.label}
                  </p>

                  <p
                    className={`mt-1 text-2xl font-bold ${summary.color}`}
                  >
                    {summary.count}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {fetchStatus.bookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  currentTime={currentTime}
                />
              ))}
            </div>
          </>
        )}
    </section>
  );
}

export function BookingsPage() {
  const { token } = useAuth();

  if (!token) {
    return null;
  }

  return (
    <BookingsDashboard
      key={token}
      token={token}
    />
  );
}
