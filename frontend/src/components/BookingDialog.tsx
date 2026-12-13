import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import type { FormEvent } from "react";
import {
  CalendarDays,
  MapPin,
  Minus,
  Plus,
  Ticket,
  X,
} from "lucide-react";
import { validateBooking } from "../bookings/bookingValidation";
import { EventPoster } from "./EventPoster";
import { resolveEventVisuals } from "../events/eventVisuals";
import type { Event } from "../types/event";

export interface BookingDialogProps {
  event: Event;
  isSubmitting: boolean;
  confirmationDisabled?: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (ticketCount: number) => void;
}

export default function BookingDialog({
  event,
  isSubmitting,
  confirmationDisabled = false,
  error,
  onClose,
  onConfirm,
}: BookingDialogProps) {
  const [quantity, setQuantity] = useState("1");
  const [currentTime, setCurrentTime] = useState(
    () => Date.now()
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const dialogRef = useRef<HTMLDivElement>(null);
  const quantityRef = useRef<HTMLInputElement>(null);

  const titleId = useId();
  const quantityId = useId();
  const errorId = useId();

  const validation = validateBooking(
    quantity,
    event.availableSeats,
    event.ticketPrice
  );

  const eventTime = new Date(event.dateTime).getTime();

  const hasStarted =
    !Number.isFinite(eventTime) ||
    eventTime <= currentTime;

  const soldOut = event.availableSeats <= 0;

  const eligibilityError = hasStarted
    ? "This event has already started."
    : soldOut
      ? "This event is sold out."
      : null;

  const validationError =
    eligibilityError ?? validation.error;

  const canConfirm = !confirmationDisabled &&
    !isSubmitting &&
    validationError === null &&
    validation.ticketCount !== null;

  const numericQuantity = Number(quantity);

  const validNumericQuantity =
    /^\d+$/.test(quantity.trim()) &&
    Number.isSafeInteger(numericQuantity) &&
    numericQuantity >= 1;

  const controlsDisabled =
    isSubmitting || soldOut || hasStarted;

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    if (
      quantityRef.current &&
      !quantityRef.current.disabled
    ) {
      quantityRef.current.focus();
    } else {
      dialogRef.current?.focus();
    }

    return () => {
      document.body.style.overflow =
        previousOverflow;

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(
      keyboardEvent: KeyboardEvent
    ) {
      if (keyboardEvent.key === "Escape") {
        keyboardEvent.preventDefault();

        if (!isSubmitting) {
          onClose();
        }

        return;
      }

      if (keyboardEvent.key !== "Tab") {
        return;
      }

      const dialog = dialogRef.current;

      if (!dialog) {
        return;
      }

      const focusableElements =
        Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button:not([disabled]), input:not([disabled]), a[href], [tabindex="0"]'
          )
        );

      if (focusableElements.length === 0) {
        keyboardEvent.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusableElements[0];

      const last =
        focusableElements[
          focusableElements.length - 1
        ];

      const active = document.activeElement;

      if (
        keyboardEvent.shiftKey &&
        (active === first ||
          !dialog.contains(active) ||
          active === dialog)
      ) {
        keyboardEvent.preventDefault();
        last.focus();
      } else if (
        !keyboardEvent.shiftKey &&
        (active === last ||
          !dialog.contains(active) ||
          active === dialog)
      ) {
        keyboardEvent.preventDefault();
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

  function changeQuantity(amount: number) {
    if (controlsDisabled) {
      return;
    }

    const current = validNumericQuantity
      ? numericQuantity
      : 1;

    const next = Math.min(
      event.availableSeats,
      Math.max(1, current + amount)
    );

    setQuantity(String(next));
  }

  function handleSubmit(
    formEvent: FormEvent<HTMLFormElement>
  ) {
    formEvent.preventDefault();

    if (
      !canConfirm ||
      validation.ticketCount === null ||
      new Date(event.dateTime).getTime() <= Date.now()
    ) {
      return;
    }

    onConfirm(validation.ticketCount);
  }

  const unitPrice = validateBooking(
    "1",
    1,
    event.ticketPrice
  ).totalPrice;

  const formattedDate = new Date(
    event.dateTime
  ).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const visuals = resolveEventVisuals(event.category);
  const CategoryIcon = visuals.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#100D1C]/65 p-4 backdrop-blur-sm">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--color-border-subtle)] bg-white p-5 shadow-2xl outline-none sm:p-7"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="font-display text-xl font-bold text-[var(--color-text-primary)]"
            >
              Book Tickets
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close booking dialog"
            disabled={isSubmitting}
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-light)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--color-brand-secondary)] disabled:opacity-40 motion-reduce:transition-none"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <EventPoster
          category={event.category}
          decorative
          aspectRatio="wide"
          loading="eager"
          className="mb-4 max-h-32 w-full rounded-xl sm:max-h-36"
        >
          <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex items-center justify-between gap-2">
            <span
              className={`inline-flex max-w-[65%] items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold shadow-xs ${visuals.badgeClassName}`}
            >
              <CategoryIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{event.category}</span>
            </span>

            <span className="rounded-full bg-[#100D1C]/75 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white backdrop-blur-xs">
              {event.eventCode}
            </span>
          </div>
        </EventPoster>

        <section className="mb-5 space-y-2.5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-light)] p-4">
          <h3 className="font-display break-words text-lg font-bold text-[var(--color-text-primary)]">
            {event.name}
          </h3>

          <div className="flex items-start gap-2 text-sm text-[var(--color-text-secondary)]">
            <MapPin
              size={16}
              className="mt-0.5 shrink-0 text-[var(--color-brand-secondary)]"
              aria-hidden="true"
            />
            <span className="break-words">{event.venue}</span>
          </div>

          <div className="flex items-start gap-2 text-sm text-[var(--color-text-secondary)]">
            <CalendarDays
              size={16}
              className="mt-0.5 shrink-0 text-[var(--color-brand-secondary)]"
              aria-hidden="true"
            />
            <span>{formattedDate}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-2.5 text-sm">
            <div className="flex items-center gap-1.5 text-[var(--color-text-secondary)]">
              <Ticket
                size={16}
                className="shrink-0 text-[var(--color-brand-primary)]"
                aria-hidden="true"
              />
              <span className="tabular-nums font-medium">
                {event.availableSeats} seats available
              </span>
            </div>

            <p className="font-semibold text-[var(--color-text-primary)] tabular-nums">
              Price per ticket: {unitPrice ?? "Unavailable"}
            </p>
          </div>
        </section>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4"
        >
          <div>
            <label
              htmlFor={quantityId}
              className="mb-2 block text-sm font-semibold text-[var(--color-text-primary)]"
            >
              Number of tickets
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={
                  controlsDisabled ||
                  !validNumericQuantity ||
                  numericQuantity <= 1
                }
                onClick={() => changeQuantity(-1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border-subtle)] bg-white text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-light)] focus-visible:outline-2 focus-visible:outline-[var(--color-brand-secondary)] disabled:opacity-40 motion-reduce:transition-none"
              >
                <Minus size={18} aria-hidden="true" />
              </button>

              <input
                ref={quantityRef}
                id={quantityId}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={quantity}
                disabled={controlsDisabled}
                aria-invalid={validationError !== null}
                aria-describedby={
                  validationError ? errorId : undefined
                }
                onChange={(inputEvent) =>
                  setQuantity(inputEvent.target.value)
                }
                className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-light)] px-3 text-center font-display text-base font-bold text-[var(--color-text-primary)] tabular-nums focus:border-[var(--color-brand-secondary)] focus:bg-white focus:outline-2 focus:outline-[var(--color-brand-secondary)] disabled:bg-slate-100"
              />

              <button
                type="button"
                aria-label="Increase quantity"
                disabled={
                  controlsDisabled ||
                  !validNumericQuantity ||
                  numericQuantity >=
                    event.availableSeats
                }
                onClick={() => changeQuantity(1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border-subtle)] bg-white text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-light)] focus-visible:outline-2 focus-visible:outline-[var(--color-brand-secondary)] disabled:opacity-40 motion-reduce:transition-none"
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>

            {validationError && (
              <p
                id={errorId}
                role="alert"
                className="mt-2 text-sm font-medium text-[var(--color-status-error)]"
              >
                {validationError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#6D28D9]/20 bg-[#6D28D9]/5 px-4 py-3.5">
            <span className="text-sm font-semibold text-[var(--color-text-primary)]">
              Total price
            </span>

            <span
              data-testid="booking-total"
              aria-live="polite"
              className="break-all font-display text-2xl font-extrabold text-[var(--color-brand-primary)] tabular-nums"
            >
              {validation.totalPrice ?? "—"}
            </span>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {isSubmitting && (
            <p
              role="status"
              className="text-sm font-medium text-[var(--color-brand-primary)]"
            >
              Booking your tickets. Please wait...
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-[var(--color-border-subtle)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-light)] focus-visible:outline-2 focus-visible:outline-[var(--color-brand-secondary)] disabled:opacity-50 motion-reduce:transition-none"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={!canConfirm}
              className="min-h-[44px] rounded-xl bg-[var(--color-brand-primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-brand-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-secondary)] disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
            >
              {isSubmitting
                ? "Booking..."
                : "Confirm Booking"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
