import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Ticket,
  TicketCheck,
  XCircle,
} from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { ApiError } from "../api/client";
import {
  listMyBookings,
  cancelBooking,
} from "../bookings/bookings.api";

import CancelBookingDialog from "../components/CancelBookingDialog";
import { DigitalTicket } from "../components/DigitalTicket";
import { getCancellationEligibility } from "../bookings/cancellationEligibility";
import { RouterLink } from "../components/RouterLink";

import type {
  BookingWithEvent,
} from "../types/booking";

type FetchStatus =
  | { type: "loading" }
  | { type: "error"; message: string }
  | { type: "success"; bookings: BookingWithEvent[] };

function BookingsSkeletonWallet() {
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
        <span>Loading your bookings...</span>
      </div>

      <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="flex items-center justify-between rounded-2xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-card)]"
          >
            <div className="space-y-2.5">
              <div className="h-3.5 w-28 animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none" />
              <div className="h-7 w-12 animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none" />
            </div>
            <div className="h-11 w-11 animate-pulse rounded-xl bg-slate-100 motion-reduce:animate-none" />
          </div>
        ))}
      </div>

      <div aria-hidden="true" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="flex flex-col overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-white shadow-[var(--shadow-card)] sm:flex-row"
          >
            <div className="aspect-[3/2] w-full animate-pulse bg-slate-200 motion-reduce:animate-none sm:aspect-auto sm:min-h-[260px] sm:w-44 md:w-48" />
            <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
              <div className="h-3 w-20 animate-pulse rounded-md bg-slate-100 motion-reduce:animate-none" />
              <div className="h-5 w-3/4 animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none" />
              <div className="h-3.5 w-1/2 animate-pulse rounded-md bg-slate-100 motion-reduce:animate-none" />
              <div className="mt-4 border-t-2 border-dashed border-slate-100 pt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-8 w-16 animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none" />
                  <div className="h-8 w-24 animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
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
  const restoreTriggerRef = useRef<HTMLElement | null>(null);
  const wasDialogOpenRef = useRef(false);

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

  useEffect(() => {
    if (selectedBooking) {
      wasDialogOpenRef.current = true;
      return;
    }

    if (!wasDialogOpenRef.current) {
      return;
    }

    wasDialogOpenRef.current = false;

    const trigger = restoreTriggerRef.current;
    restoreTriggerRef.current = null;

    // Restore focus only after React re-enables (or unmounts) the trigger button.
    if (
      trigger &&
      trigger.isConnected &&
      !(
        trigger instanceof HTMLButtonElement &&
        trigger.disabled
      )
    ) {
      trigger.focus();
    }
  }, [selectedBooking]);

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

    // Capture the active trigger before setting selectedBooking disables it (which blurs it in Chromium).
    restoreTriggerRef.current =
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== document.body
        ? document.activeElement
        : null;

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
    <section className="space-y-8">
      <header className="space-y-1.5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--color-brand-primary)]">
          YOUR EXPERIENCES
        </p>

        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--color-text-primary)] sm:text-4xl">
          My Bookings
        </h1>

        <p className="text-sm text-[var(--color-text-secondary)] sm:text-base">
          Your next unforgettable moments, all in one place.
        </p>
      </header>

      {cancellationSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-status-success)]"
            aria-hidden="true"
          />
          <span>{cancellationSuccess}</span>
        </div>
      )}

      {cancellationWarning && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-status-warning)]"
            aria-hidden="true"
          />
          <span>{cancellationWarning}</span>
        </div>
      )}

      {fetchStatus.type === "loading" && <BookingsSkeletonWallet />}

      {fetchStatus.type === "error" && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 shadow-xs">
          <div className="flex items-start gap-3">
            <AlertCircle
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-status-error)]"
              aria-hidden="true"
            />
            <div className="flex-1">
              <p
                role="alert"
                className="text-sm font-semibold text-red-800"
              >
                {cancellationSuccess
                  ? "Your cancellation was successful, but we could not refresh booking history. Retry to update your bookings."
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
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--color-brand-primary)] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--color-brand-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-secondary)] motion-reduce:transition-none"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        </div>
      )}

      {fetchStatus.type === "success" &&
        fetchStatus.bookings.length === 0 && (
          <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-white p-10 text-center shadow-[var(--shadow-card)]">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#6D28D9]/10 text-[var(--color-brand-primary)]">
              <TicketCheck
                className="h-7 w-7"
                aria-hidden="true"
              />
            </div>

            <h2 className="font-display text-lg font-bold text-[var(--color-text-primary)]">
              No bookings yet
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--color-text-secondary)]">
              Explore upcoming events and book tickets to fill your digital ticket wallet.
            </p>

            <div className="mt-6">
              <RouterLink
                to="/"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--color-brand-primary)] px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-brand-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-secondary)] motion-reduce:transition-none"
              >
                <Ticket className="h-4 w-4" aria-hidden="true" />
                <span>Explore Events</span>
              </RouterLink>
            </div>
          </div>
        )}

      {fetchStatus.type === "success" &&
        fetchStatus.bookings.length > 0 && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  label: "Total bookings",
                  count: fetchStatus.bookings.length,
                  color: "text-[var(--color-text-primary)]",
                  Icon: Ticket,
                  iconWrapClass: "bg-[#6D28D9]/10 text-[var(--color-brand-primary)]",
                },
                {
                  label: "Confirmed bookings",
                  count: fetchStatus.bookings.filter(
                    (booking) =>
                      booking.status === "CONFIRMED"
                  ).length,
                  color: "text-[var(--color-status-success)]",
                  Icon: CheckCircle2,
                  iconWrapClass: "bg-emerald-50 text-[var(--color-status-success)]",
                },
                {
                  label: "Cancelled bookings",
                  count: fetchStatus.bookings.filter(
                    (booking) =>
                      booking.status === "CANCELLED"
                  ).length,
                  color: "text-[var(--color-text-secondary)]",
                  Icon: XCircle,
                  iconWrapClass: "bg-slate-100 text-[var(--color-text-secondary)]",
                },
              ].map((summary) => {
                const SummaryIcon = summary.Icon;

                return (
                  <div
                    key={summary.label}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-card)]"
                  >
                    <div>
                      <p className="text-sm font-medium text-[var(--color-text-secondary)]">
                        {summary.label}
                      </p>

                      <p
                        className={`mt-1.5 font-display text-3xl font-extrabold tabular-nums ${summary.color}`}
                      >
                        {summary.count}
                      </p>
                    </div>

                    <div
                      aria-hidden="true"
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${summary.iconWrapClass}`}
                    >
                      <SummaryIcon className="h-5 w-5" />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {fetchStatus.bookings.map((booking) => (
                <DigitalTicket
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
