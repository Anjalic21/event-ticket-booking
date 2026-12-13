import { CalendarDays, MapPin } from "lucide-react";

import { EventPoster } from "./EventPoster";
import { StatusBadge } from "./StatusBadge";
import { resolveEventVisuals } from "../events/eventVisuals";
import { getCancellationEligibility } from "../bookings/cancellationEligibility";
import type { BookingWithEvent } from "../types/booking";

export interface DigitalTicketProps {
  booking: BookingWithEvent;
  currentTime: number;
  cancellationDisabled: boolean;
  onCancel: (booking: BookingWithEvent) => void;
}

function formatPrice(price: string): string {
  const value = Number(price);

  return Number.isFinite(value) ? value.toFixed(2) : price;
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

export function DigitalTicket({
  booking,
  currentTime,
  cancellationDisabled,
  onCancel,
}: DigitalTicketProps) {
  const isCancelled = booking.status === "CANCELLED";
  const eligibility = getCancellationEligibility(booking, currentTime);
  const visuals = resolveEventVisuals(booking.event.category);
  const CategoryIcon = visuals.icon;
  const dateBadge = formatDateBadge(booking.event.dateTime);
  const canCancel =
    booking.status === "CONFIRMED" &&
    eligibility === "Eligible for cancellation";

  return (
    <article
      aria-label={booking.event.name}
      className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl border shadow-[var(--shadow-card)] transition-all duration-200 motion-reduce:transition-none sm:flex-row ${
        isCancelled
          ? "border-slate-200 bg-slate-50/75"
          : `border-[var(--color-border-subtle)] bg-white hover:-translate-y-0.5 hover:shadow-[var(--shadow-card-hover)] motion-reduce:hover:translate-y-0 ${visuals.borderAccentClassName}`
      }`}
    >
      <EventPoster
        category={booking.event.category}
        decorative
        aspectRatio="card"
        zoomOnHover={!isCancelled}
        className={`shrink-0 sm:aspect-auto sm:min-h-[260px] sm:w-44 md:w-48 ${
          isCancelled ? "[&_img]:grayscale-[35%] [&_img]:brightness-95" : ""
        }`}
      >
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2 sm:flex-col sm:items-start">
          <StatusBadge
            status={isCancelled ? "cancelled" : "confirmed"}
            className="shrink-0 shadow-xs"
          />

          <span
            className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-xs ${visuals.badgeClassName}`}
          >
            <CategoryIcon
              className="h-3.5 w-3.5 shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">{booking.event.category}</span>
          </span>
        </div>

        {dateBadge && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 z-10 flex min-w-[48px] flex-col items-center rounded-xl bg-white/95 px-2.5 py-1.5 text-center shadow-sm backdrop-blur-xs"
          >
            <span
              className={`text-[10px] font-bold tracking-wider ${
                isCancelled
                  ? "text-slate-500"
                  : "text-[var(--color-brand-primary)]"
              }`}
            >
              {dateBadge.month}
            </span>
            <span className="font-display text-base font-extrabold leading-tight text-[var(--color-text-primary)] tabular-nums">
              {dateBadge.day}
            </span>
          </div>
        )}
      </EventPoster>

      <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
        <div className="min-w-0">
          <p className="break-all font-mono text-xs font-semibold tracking-wide text-[var(--color-text-secondary)]">
            {booking.event.eventCode}
          </p>

          <h2 className="font-display mt-1 break-words text-lg font-bold leading-snug text-[var(--color-text-primary)]">
            {booking.event.name}
          </h2>
        </div>

        <div className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)]">
          <div className="flex items-start gap-2">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-brand-secondary)]"
              aria-hidden="true"
            />
            <span className="break-words">{booking.event.venue}</span>
          </div>

          <div className="flex items-start gap-2">
            <CalendarDays
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-brand-secondary)]"
              aria-hidden="true"
            />
            <span>{formatDateTime(booking.event.dateTime)}</span>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="-mx-5 my-4 flex items-center sm:-mx-6"
        >
          <span className="h-5 w-2.5 shrink-0 rounded-r-full border-y border-r border-[var(--color-border-subtle)] bg-[var(--color-surface-light)]" />
          <span className="flex-1 border-t-2 border-dashed border-[var(--color-border-subtle)]" />
          <span className="h-5 w-2.5 shrink-0 rounded-l-full border-y border-l border-[var(--color-border-subtle)] bg-[var(--color-surface-light)]" />
        </div>

        <dl className="grid grid-cols-2 gap-4">
          <div className="min-w-0">
            <dt className="text-xs font-medium text-[var(--color-text-secondary)]">
              Tickets booked
            </dt>
            <dd className="mt-1 font-display text-lg font-bold text-[var(--color-text-primary)] tabular-nums">
              {booking.ticketCount}
            </dd>
          </div>

          <div className="min-w-0">
            <dt className="text-xs font-medium text-[var(--color-text-secondary)]">
              Total price
            </dt>
            <dd className="mt-1 break-words font-display text-lg font-bold text-[var(--color-text-primary)] tabular-nums">
              {formatPrice(booking.totalPrice)}
            </dd>
          </div>
        </dl>

        <p className="mt-3 text-xs text-[var(--color-text-secondary)]">
          Booked on {formatDateTime(booking.bookedAt)}
        </p>

        <div className="mt-auto pt-4">
          <p className="rounded-xl bg-[var(--color-surface-light)] px-3 py-2 text-center text-xs font-medium text-[var(--color-text-secondary)]">
            {eligibility}
          </p>

          {canCancel && (
            <button
              type="button"
              disabled={cancellationDisabled}
              onClick={() => onCancel(booking)}
              className="mt-3 flex min-h-[44px] w-full items-center justify-center rounded-xl border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
            >
              Cancel Booking
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
