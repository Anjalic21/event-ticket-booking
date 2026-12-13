import {
  useEffect,
  useId,
  useRef,
} from "react";

import {
  AlertTriangle,
  X,
} from "lucide-react";

import type {
  BookingWithEvent,
} from "../types/booking";

interface CancelBookingDialogProps {
  booking: BookingWithEvent;
  isSubmitting: boolean;
  confirmationDisabled: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: () => void;
}

export default function CancelBookingDialog({
  booking,
  isSubmitting,
  confirmationDisabled,
  error,
  onClose,
  onConfirm,
}: CancelBookingDialogProps) {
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
        (active === first || !dialog.contains(active))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (active === last || !dialog.contains(active))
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
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <AlertTriangle
              size={22}
              aria-hidden="true"
            />
          </div>

          <h2
            id={titleId}
            className="flex-1 text-xl font-bold text-slate-900"
          >
            Cancel Booking
          </h2>

          <button
            type="button"
            aria-label="Close cancellation dialog"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"
          >
            <X size={22} aria-hidden="true" />
          </button>
        </div>

        <p
          id={descriptionId}
          className="mt-5 text-sm text-slate-600"
        >
          Are you sure you want to cancel this booking?
          Your reserved seats will become available to
          other users.
        </p>

        <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="break-words font-semibold text-slate-900">
            {booking.event.name}
          </h3>

          <p className="text-sm text-slate-600">
            {booking.event.venue}
          </p>

          <p className="text-sm text-slate-600">
            {booking.ticketCount}{" "}
            {booking.ticketCount === 1
              ? "ticket"
              : "tickets"}
          </p>

          <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-3 text-sm">
            <span>Total booking price</span>

            <strong>
              {Number(booking.totalPrice).toFixed(2)}
            </strong>
          </div>
        </div>

        <p className="mt-4 text-sm text-slate-600">
          This cancellation cannot be undone.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {isSubmitting && (
          <p
            role="status"
            className="mt-4 text-sm font-medium text-indigo-700"
          >
            Cancelling your booking. Please wait...
          </p>
        )}

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            ref={keepButtonRef}
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-50"
          >
            Keep Booking
          </button>

          <button
            type="button"
            disabled={
              isSubmitting || confirmationDisabled
            }
            onClick={onConfirm}
            className="rounded-xl bg-red-700 px-4 py-3 font-semibold text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting
              ? "Cancelling..."
              : "Confirm Cancellation"}
          </button>
        </div>
      </div>
    </div>
  );
}
