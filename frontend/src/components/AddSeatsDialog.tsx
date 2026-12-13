import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import {
  Minus,
  Plus,
  X,
} from "lucide-react";

import { validateAddSeats } from "../events/addSeatsValidation";
import { EventPoster } from "./EventPoster";
import { resolveEventVisuals } from "../events/eventVisuals";
import type { Event } from "../types/event";

export interface AddSeatsDialogProps {
  event: Event;
  isSubmitting: boolean;
  confirmationDisabled: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (seatCount: number) => void;
}

export default function AddSeatsDialog({
  event,
  isSubmitting,
  confirmationDisabled,
  error,
  onClose,
  onConfirm,
}: AddSeatsDialogProps) {
  const [quantity, setQuantity] = useState("1");

  const dialogRef = useRef<HTMLDivElement>(null);
  const quantityRef = useRef<HTMLInputElement>(null);

  const titleId = useId();
  const descriptionId = useId();
  const quantityId = useId();
  const errorId = useId();

  const validation = validateAddSeats(
    quantity,
    event.availableSeats
  );

  const seatCount = validation.seatCount;

  const canConfirm =
    !isSubmitting &&
    !confirmationDisabled &&
    seatCount !== null &&
    validation.error === null;

  const canDecrease =
    !isSubmitting &&
    seatCount !== null &&
    seatCount > 1;

  const canIncrease =
    !isSubmitting &&
    seatCount !== null &&
    validateAddSeats(
      String(seatCount + 1),
      event.availableSeats
    ).error === null;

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
    if (isSubmitting) {
      dialogRef.current?.focus();
    }
  }, [isSubmitting]);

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

      const focusableElements = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          "button:not([disabled]), input:not([disabled])"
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
        (
          active === first ||
          active === dialog ||
          !dialog.contains(active)
        )
      ) {
        keyboardEvent.preventDefault();
        last.focus();
      } else if (
        !keyboardEvent.shiftKey &&
        (
          active === last ||
          active === dialog ||
          !dialog.contains(active)
        )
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

  function handleClose() {
    if (!isSubmitting) {
      onClose();
    }
  }

  function changeQuantity(amount: number) {
    if (
      isSubmitting ||
      seatCount === null
    ) {
      return;
    }

    const nextQuantity = String(
      seatCount + amount
    );

    const nextValidation = validateAddSeats(
      nextQuantity,
      event.availableSeats
    );

    if (nextValidation.error === null) {
      setQuantity(nextQuantity);
    }
  }

  function handleSubmit(
    formEvent: FormEvent<HTMLFormElement>
  ) {
    formEvent.preventDefault();

    if (!canConfirm || seatCount === null) {
      return;
    }

    onConfirm(seatCount);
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
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#6D28D9]/10 text-[var(--color-brand-primary)]">
            <Plus size={22} aria-hidden="true" />
          </div>

          <h2
            id={titleId}
            className="flex-1 font-display text-xl font-bold text-[var(--color-text-primary)]"
          >
            Add Seats
          </h2>

          <button
            type="button"
            aria-label="Close add seats dialog"
            disabled={isSubmitting}
            onClick={handleClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-light)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--color-brand-secondary)] disabled:opacity-40 motion-reduce:transition-none"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <p
          id={descriptionId}
          className="mt-4 text-sm text-[var(--color-text-secondary)]"
        >
          Increase the available ticket inventory
          for this event.
        </p>

        <section className="my-5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-light)] p-4">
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

              <p className="break-words text-xs text-[var(--color-text-secondary)]">
                {event.venue}
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-3 text-sm">
            <span className="font-medium text-[var(--color-text-secondary)]">
              Current available seats
            </span>

            <strong className="font-display text-base font-bold text-[var(--color-text-primary)] tabular-nums">
              {event.availableSeats}
            </strong>
          </div>
        </section>

        <form
          aria-label="Add seats form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5"
        >
          <div>
            <label
              htmlFor={quantityId}
              className="mb-2 block text-sm font-semibold text-[var(--color-text-primary)]"
            >
              Number of seats to add
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={!canDecrease}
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
                disabled={isSubmitting}
                aria-invalid={
                  validation.error !== null
                }
                aria-describedby={
                  validation.error
                    ? errorId
                    : undefined
                }
                onChange={(inputEvent) => {
                  if (!isSubmitting) {
                    setQuantity(
                      inputEvent.target.value
                    );
                  }
                }}
                className="h-11 min-w-0 flex-1 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-light)] px-3 text-center font-display text-base font-bold text-[var(--color-text-primary)] tabular-nums focus:border-[var(--color-brand-secondary)] focus:bg-white focus:outline-2 focus-visible:outline-[var(--color-brand-secondary)] disabled:bg-slate-100"
              />

              <button
                type="button"
                aria-label="Increase quantity"
                disabled={!canIncrease}
                onClick={() => changeQuantity(1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border-subtle)] bg-white text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-light)] focus-visible:outline-2 focus-visible:outline-[var(--color-brand-secondary)] disabled:opacity-40 motion-reduce:transition-none"
              >
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>

            {validation.error && (
              <p
                id={errorId}
                role="alert"
                className="mt-2 text-sm font-medium text-[var(--color-status-error)]"
              >
                {validation.error}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/75 px-4 py-3.5">
            <span className="text-sm font-semibold text-emerald-950">
              Projected available seats
            </span>

            <span
              data-testid="projected-available-seats"
              aria-live="polite"
              className="break-all font-display text-2xl font-extrabold text-[var(--color-status-success)] tabular-nums"
            >
              {validation.projectedAvailableSeats ?? "—"}
            </span>
          </div>

          <div className="space-y-1 text-xs font-medium text-[var(--color-text-secondary)]">
            <p>
              Existing bookings will remain unchanged.
            </p>

            <p>
              Final availability will be confirmed
              by the server.
            </p>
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
              Adding seats. Please wait...
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleClose}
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
                ? "Adding seats..."
                : "Add Seats"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
