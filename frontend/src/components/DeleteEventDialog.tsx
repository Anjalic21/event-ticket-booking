import {
  useEffect,
  useId,
  useRef,
} from "react";

import {
  AlertTriangle,
  CalendarDays,
  MapPin,
  X,
} from "lucide-react";

import { EventPoster } from "./EventPoster";
import { resolveEventVisuals } from "../events/eventVisuals";
import type { Event } from "../types/event";

export interface DeleteEventDialogProps {
  event: Event;
  isSubmitting: boolean;
  confirmationDisabled: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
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

export default function DeleteEventDialog({
  event,
  isSubmitting,
  confirmationDisabled,
  error,
  onClose,
  onConfirm,
}: DeleteEventDialogProps) {
  const titleId = useId();
  const descriptionId = useId();

  const dialogRef = useRef<HTMLDivElement>(null);
  const keepButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    keepButtonRef.current?.focus();

    return () => {
      document.body.style.overflow =
        previousOverflow;

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, []);

  useEffect(() => {
    if (isSubmitting) {
      dialogRef.current?.focus();
    }
  }, [isSubmitting]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();

        if (!isSubmitting) {
          onClose();
        }

        return;
      }

      if (event.key !== "Tab") {
        return;
      }

      const dialog = dialogRef.current;

      if (!dialog) {
        return;
      }

      const buttons = Array.from(
        dialog.querySelectorAll<HTMLButtonElement>(
          "button:not([disabled])"
        )
      );

      if (buttons.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      const active = document.activeElement;

      if (
        event.shiftKey &&
        (
          active === first ||
          active === dialog ||
          !dialog.contains(active)
        )
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (
          active === last ||
          active === dialog ||
          !dialog.contains(active)
        )
      ) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [isSubmitting, onClose]);

  function handleClose() {
    if (!isSubmitting) {
      onClose();
    }
  }

  function handleConfirm() {
    if (
      !isSubmitting &&
      !confirmationDisabled
    ) {
      onConfirm();
    }
  }

  const visuals = resolveEventVisuals(event.category);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#100D1C]/65 p-4 backdrop-blur-sm">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-2xl outline-none sm:p-7"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[var(--color-status-error)]">
            <AlertTriangle
              size={22}
              aria-hidden="true"
            />
          </div>

          <h2
            id={titleId}
            className="flex-1 font-display text-xl font-bold text-[var(--color-text-primary)]"
          >
            Delete Event
          </h2>

          <button
            type="button"
            aria-label="Close deletion dialog"
            disabled={isSubmitting}
            onClick={handleClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-light)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--color-brand-secondary)] disabled:opacity-40 motion-reduce:transition-none"
          >
            <X
              size={20}
              aria-hidden="true"
            />
          </button>
        </div>

        <p
          id={descriptionId}
          className="mt-4 text-sm leading-relaxed text-[var(--color-text-secondary)]"
        >
          Are you sure you want to permanently
          delete this event?
        </p>

        <div className="mt-5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-light)] p-4">
          <div className="flex items-start gap-3.5">
            <EventPoster
              category={event.category}
              decorative
              aspectRatio="square"
              loading="eager"
              className="h-16 w-16 shrink-0 rounded-xl"
            />

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${visuals.badgeClassName}`}
                >
                  {event.category}
                </span>
                <span className="break-words font-mono text-[11px] font-semibold text-[var(--color-text-secondary)]">
                  {event.eventCode}
                </span>
              </div>

              <h3 className="font-display break-words text-base font-bold text-[var(--color-text-primary)]">
                {event.name}
              </h3>

              <div className="flex items-start gap-1.5 text-xs text-[var(--color-text-secondary)]">
                <MapPin
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span className="break-words">{event.venue}</span>
              </div>

              <div className="flex items-start gap-1.5 text-xs text-[var(--color-text-secondary)]">
                <CalendarDays
                  className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>{formatDateTime(event.dateTime)}</span>
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-3 text-sm">
            <span className="font-medium text-[var(--color-text-secondary)]">
              Available seats
            </span>

            <strong className="font-display text-base font-bold text-[var(--color-text-primary)] tabular-nums">
              {event.availableSeats}
            </strong>
          </div>
        </div>

        <div className="mt-4 space-y-1.5 rounded-xl border border-red-200 bg-red-50/70 p-3.5 text-xs font-medium text-red-800">
          <p>
            This action cannot be undone.
          </p>

          <p>
            Events with existing bookings cannot be deleted.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {isSubmitting && (
          <p
            role="status"
            className="mt-4 text-sm font-medium text-[var(--color-brand-primary)]"
          >
            Deleting event. Please wait...
          </p>
        )}

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            ref={keepButtonRef}
            type="button"
            disabled={isSubmitting}
            onClick={handleClose}
            className="min-h-[44px] rounded-xl border border-[var(--color-border-subtle)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-light)] focus-visible:outline-2 focus-visible:outline-[var(--color-brand-secondary)] disabled:opacity-50 motion-reduce:transition-none"
          >
            Keep Event
          </button>

          <button
            type="button"
            disabled={
              isSubmitting ||
              confirmationDisabled
            }
            onClick={handleConfirm}
            className="min-h-[44px] rounded-xl bg-[var(--color-status-error)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
          >
            {isSubmitting
              ? "Deleting..."
              : "Confirm Deletion"}
          </button>
        </div>
      </div>
    </div>
  );
}
