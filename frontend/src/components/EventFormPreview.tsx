import { useId } from "react";
import { CalendarDays, MapPin, Sparkles } from "lucide-react";

import { EventPoster } from "./EventPoster";
import { StatusBadge } from "./StatusBadge";
import { resolveEventVisuals } from "../events/eventVisuals";
import type { EventFormValues } from "../events/eventFormValidation";

export interface EventFormPreviewProps {
  values: EventFormValues;
}

const LOCAL_DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;
const SEAT_PATTERN = /^\d+$/;
const MAX_TICKET_PRICE = 9999999999.99;
const MAX_AVAILABLE_SEATS = 2147483647;

function parseValidDate(raw: string): Date | null {
  const trimmed = raw.trim();
  const match = LOCAL_DATE_TIME_PATTERN.exec(trimmed);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);

  if (
    year < 1 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour > 23 ||
    minute > 59
  ) {
    return null;
  }

  const date = new Date(0);
  date.setFullYear(year, month - 1, day);
  date.setHours(hour, minute, 0, 0);

  if (
    !Number.isFinite(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return null;
  }

  return date;
}

function parseValidPrice(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || !PRICE_PATTERN.test(trimmed)) {
    return null;
  }

  const numeric = Number(trimmed);
  if (!Number.isFinite(numeric) || numeric > MAX_TICKET_PRICE) {
    return null;
  }

  return numeric.toFixed(2);
}

function parseValidSeats(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed || !SEAT_PATTERN.test(trimmed)) {
    return null;
  }

  const numeric = Number(trimmed);
  if (!Number.isSafeInteger(numeric) || numeric > MAX_AVAILABLE_SEATS) {
    return null;
  }

  return numeric;
}

export function EventFormPreview({ values }: EventFormPreviewProps) {
  const headingId = useId();

  const eventCode = values.eventCode.trim() || "CODE-TBD";
  const eventName = values.name.trim() || "Untitled Event";
  const venue = values.venue.trim() || "Venue to be announced";
  const category = values.category.trim();
  const parsedDate = parseValidDate(values.dateTime);
  const formattedPrice = parseValidPrice(values.ticketPrice);
  const validSeats = parseValidSeats(values.availableSeats);

  const visuals = resolveEventVisuals(category);
  const CategoryIcon = visuals.icon;

  const formattedDateTime = parsedDate
    ? parsedDate.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Date & time pending";

  const dateBadge = parsedDate
    ? {
        month: parsedDate
          .toLocaleString(undefined, { month: "short" })
          .toUpperCase(),
        day: String(parsedDate.getDate()),
      }
    : null;

  return (
    <aside
      aria-labelledby={headingId}
      className="space-y-4 rounded-2xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-[var(--shadow-card)] sm:p-6"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border-subtle)] pb-3.5">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#6D28D9]/10 text-[var(--color-brand-primary)]"
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2
              id={headingId}
              className="font-display text-sm font-bold text-[var(--color-text-primary)]"
            >
              Live Event Preview
            </h2>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Draft appearance using Eventora category artwork
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-white shadow-xs">
        <EventPoster
          category={category}
          decorative
          aspectRatio="card"
        >
          <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-start justify-between gap-2">
            <span
              className={`inline-flex max-w-[60%] items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-xs ${visuals.badgeClassName}`}
            >
              <CategoryIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{category || "Category"}</span>
            </span>

            {validSeats !== null ? (
              <StatusBadge
                status={validSeats === 0 ? "sold-out" : "available"}
                className="shrink-0 shadow-xs"
              />
            ) : (
              <span className="rounded-full border border-white/25 bg-[#100D1C]/70 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-xs">
                Draft
              </span>
            )}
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

        <div className="space-y-4 p-5">
          <div className="min-w-0">
            <p className="break-all font-mono text-xs font-semibold tracking-wide text-[var(--color-text-secondary)]">
              {eventCode}
            </p>
            <h3 className="font-display mt-1 break-words text-lg font-bold leading-snug text-[var(--color-text-primary)]">
              {eventName}
            </h3>
          </div>

          <div className="space-y-2 text-sm text-[var(--color-text-secondary)]">
            <div className="flex items-start gap-2">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-brand-secondary)]"
                aria-hidden="true"
              />
              <span className="break-words">{venue}</span>
            </div>

            <div className="flex items-start gap-2">
              <CalendarDays
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-brand-secondary)]"
                aria-hidden="true"
              />
              <span>{formattedDateTime}</span>
            </div>
          </div>

          <div className="flex items-end justify-between gap-4 border-t border-[var(--color-border-subtle)] pt-4">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                Price
              </p>
              <p className="mt-0.5 break-words font-display text-lg font-bold text-[var(--color-text-primary)] tabular-nums">
                {formattedPrice ?? "Price not set"}
              </p>
            </div>

            <div className="min-w-0 text-right">
              <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                Available seats
              </p>
              <p className="mt-0.5 font-display text-lg font-bold text-[var(--color-text-primary)] tabular-nums">
                {validSeats !== null ? validSeats : "Seats not set"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
