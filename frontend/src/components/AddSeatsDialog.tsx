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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl outline-none sm:p-7"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <Plus size={22} aria-hidden="true" />
          </div>

          <h2
            id={titleId}
            className="flex-1 text-xl font-bold text-slate-900"
          >
            Add Seats
          </h2>

          <button
            type="button"
            aria-label="Close add seats dialog"
            disabled={isSubmitting}
            onClick={handleClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-40"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        <p
          id={descriptionId}
          className="mt-4 text-sm text-slate-600"
        >
          Increase the available ticket inventory
          for this event.
        </p>

        <section className="my-5 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="break-words font-semibold text-slate-900">
            {event.name}
          </h3>

          <p className="break-words text-sm text-slate-500">
            {event.eventCode}
          </p>

          <p className="break-words text-sm text-slate-600">
            {event.venue}
          </p>

          <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-3 text-sm">
            <span className="text-slate-600">
              Current available seats
            </span>

            <strong className="text-slate-900">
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
              className="mb-2 block text-sm font-semibold text-slate-700"
            >
              Number of seats to add
            </label>

            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={!canDecrease}
                onClick={() => changeQuantity(-1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-40"
              >
                <Minus size={20} aria-hidden="true" />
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
                className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-center font-semibold text-slate-900 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600 disabled:bg-slate-100"
              />

              <button
                type="button"
                aria-label="Increase quantity"
                disabled={!canIncrease}
                onClick={() => changeQuantity(1)}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-40"
              >
                <Plus size={20} aria-hidden="true" />
              </button>
            </div>

            {validation.error && (
              <p
                id={errorId}
                role="alert"
                className="mt-2 text-sm text-red-700"
              >
                {validation.error}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
            <span className="font-medium text-slate-700">
              Projected available seats
            </span>

            <span
              data-testid="projected-available-seats"
              aria-live="polite"
              className="break-all text-xl font-bold text-indigo-700"
            >
              {validation.projectedAvailableSeats ?? "—"}
            </span>
          </div>

          <div className="space-y-1 text-sm text-slate-600">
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
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {isSubmitting && (
            <p
              role="status"
              className="text-sm font-medium text-indigo-700"
            >
              Adding seats. Please wait...
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleClose}
              className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={!canConfirm}
              className="rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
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
