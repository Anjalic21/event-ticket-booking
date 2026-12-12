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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl outline-none sm:p-7"
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2
            id={titleId}
            className="text-xl font-bold text-slate-900"
          >
            Book Tickets
          </h2>

          <button
            type="button"
            aria-label="Close booking dialog"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-40"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        <section className="mb-6 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="break-words text-lg font-semibold text-slate-900">
            {event.name}
          </h3>

          <div className="flex items-center gap-2 text-sm text-slate-600">
            <MapPin size={17} aria-hidden="true" />
            <span>{event.venue}</span>
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-600">
            <CalendarDays
              size={17}
              aria-hidden="true"
            />
            <span>{formattedDate}</span>
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-600">
            <Ticket size={17} aria-hidden="true" />
            <span>
              {event.availableSeats} seats available
            </span>
          </div>

          <p className="text-sm font-medium text-slate-700">
            Price per ticket: {unitPrice ?? "Unavailable"}
          </p>
        </section>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-5"
        >
          <div>
            <label
              htmlFor={quantityId}
              className="mb-2 block text-sm font-semibold text-slate-700"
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
                disabled={controlsDisabled}
                aria-invalid={validationError !== null}
                aria-describedby={
                  validationError ? errorId : undefined
                }
                onChange={(inputEvent) =>
                  setQuantity(inputEvent.target.value)
                }
                className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 px-3 text-center font-semibold text-slate-900 focus:border-indigo-600 focus:outline-2 focus:outline-indigo-600 disabled:bg-slate-100"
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
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-40"
              >
                <Plus size={20} aria-hidden="true" />
              </button>
            </div>

            {validationError && (
              <p
                id={errorId}
                role="alert"
                className="mt-2 text-sm text-red-700"
              >
                {validationError}
              </p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-100 bg-indigo-50 p-4">
            <span className="font-medium text-slate-700">
              Total price
            </span>

            <span
              data-testid="booking-total"
              aria-live="polite"
              className="break-all text-xl font-bold text-indigo-700"
            >
              {validation.totalPrice ?? "—"}
            </span>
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
              Booking your tickets. Please wait...
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={!canConfirm}
              className="rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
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
