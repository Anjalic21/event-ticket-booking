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
import {
  listMyBookings,
  cancelBooking,
} from "../bookings/bookings.api";

import CancelBookingDialog from "../components/CancelBookingDialog";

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
  cancellationDisabled: boolean;
  onCancel: (booking: BookingWithEvent) => void;
}

function BookingCard({
  booking,
  currentTime,
  cancellationDisabled,
  onCancel,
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

        {booking.status === "CONFIRMED" &&
          eligibility === "Eligible for cancellation" && (
            <button
              type="button"
              disabled={cancellationDisabled}
              onClick={() => onCancel(booking)}
              className="mt-3 w-full rounded-xl border border-red-200 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600 disabled:opacity-50"
            >
              Cancel Booking
            </button>
          )}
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
  const cancellationOperationRef = useRef(0);
  const cancellationLockRef = useRef(false);

  const [selectedBooking, setSelectedBooking] =
    useState<BookingWithEvent | null>(null);

  const [isCancelling, setIsCancelling] =
    useState(false);

  const [cancellationError, setCancellationError] =
    useState<string | null>(null);

  const [cancellationSuccess, setCancellationSuccess] =
    useState<string | null>(null);

  const [cancellationWarning, setCancellationWarning] =
    useState<string | null>(null);

  const [uncertainOutcome, setUncertainOutcome] =
    useState(false);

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
      cancellationOperationRef.current += 1;
      cancellationLockRef.current = false;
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
    if (cancellationLockRef.current) {
      return;
    }

    setFetchStatus({ type: "loading" });

    loadBookings();
  }

  function handleOpenCancellation(
    booking: BookingWithEvent
  ) {
    if (
      cancellationLockRef.current ||
      selectedBooking ||
      booking.status !== "CONFIRMED" ||
      getCancellationEligibility(
        booking,
        Date.now()
      ) !== "Eligible for cancellation"
    ) {
      return;
    }

    setCancellationError(null);
    setCancellationSuccess(null);
    setCancellationWarning(null);
    setUncertainOutcome(false);
    setSelectedBooking(booking);
  }

  function handleCloseCancellation() {
    if (cancellationLockRef.current) {
      return;
    }

    if (uncertainOutcome) {
      setCancellationWarning(cancellationError);
      setFetchStatus({ type: "loading" });
      loadBookings();
    }

    setSelectedBooking(null);
    setCancellationError(null);
    setUncertainOutcome(false);
  }

  async function handleConfirmCancellation() {
    if (
      !selectedBooking ||
      cancellationLockRef.current ||
      uncertainOutcome
    ) {
      return;
    }

    const booking = selectedBooking;

    if (
      booking.status !== "CONFIRMED" ||
      getCancellationEligibility(
        booking,
        Date.now()
      ) !== "Eligible for cancellation"
    ) {
      setCancellationError(
        "This booking is no longer eligible for cancellation."
      );
      return;
    }

    cancellationLockRef.current = true;

    const operationId =
      ++cancellationOperationRef.current;

    setIsCancelling(true);
    setCancellationError(null);
    setCancellationSuccess(null);
    setCancellationWarning(null);

    try {
      const response = await cancelBooking(
        token,
        booking.id
      );

      if (
        operationId !== cancellationOperationRef.current
      ) {
        return;
      }

      if (
        response?.booking?.id !== booking.id ||
        response.booking.status !== "CANCELLED" ||
        typeof response.message !== "string" ||
        !response.message.trim()
      ) {
        throw new ApiError(
          200,
          "Invalid response from the server"
        );
      }

      setFetchStatus((previous) => {
        if (previous.type !== "success") {
          return previous;
        }

        return {
          type: "success",
          bookings: previous.bookings.map((item) =>
            item.id === booking.id
              ? { ...item, status: "CANCELLED" }
              : item
          ),
        };
      });

      setSelectedBooking(null);
      setCancellationSuccess(response.message);

      loadBookings();
    } catch (error: unknown) {
      if (
        operationId !== cancellationOperationRef.current
      ) {
        return;
      }

      const message =
        error instanceof ApiError
          ? error.message
          : "Unable to cancel booking";

      if (
        error instanceof ApiError &&
        [403, 404, 409].includes(error.status)
      ) {
        setSelectedBooking(null);
        setCancellationWarning(message);
        setFetchStatus({ type: "loading" });

        loadBookings();
      } else if (
        error instanceof ApiError &&
        error.status >= 400 &&
        error.status < 500 &&
        error.status !== 408
      ) {
        setCancellationError(message);
      } else {
        setUncertainOutcome(true);

        setCancellationError(
          `${message}. The cancellation outcome is uncertain. Close this dialog to refresh your booking history before trying again.`
        );
      }
    } finally {
      if (
        operationId === cancellationOperationRef.current
      ) {
        cancellationLockRef.current = false;
        setIsCancelling(false);
      }
    }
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

      {cancellationSuccess && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
        >
          {cancellationSuccess}
        </div>
      )}

      {cancellationWarning && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          {cancellationWarning}
        </div>
      )}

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
            {cancellationSuccess
              ? "Your cancellation was successful, but we could not refresh booking history. Retry to update your bookings."
              : fetchStatus.message}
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
                  cancellationDisabled={
                    isCancelling || selectedBooking !== null
                  }
                  onCancel={handleOpenCancellation}
                />
              ))}
            </div>
          </>
        )}
      {selectedBooking && (
        <CancelBookingDialog
          key={selectedBooking.id}
          booking={selectedBooking}
          isSubmitting={isCancelling}
          confirmationDisabled={
            uncertainOutcome ||
            getCancellationEligibility(
              selectedBooking,
              currentTime
            ) !== "Eligible for cancellation"
          }
          error={cancellationError}
          onClose={handleCloseCancellation}
          onConfirm={handleConfirmCancellation}
        />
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
