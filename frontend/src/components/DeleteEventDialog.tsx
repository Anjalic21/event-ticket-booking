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
            Delete Event
          </h2>

          <button
            type="button"
            aria-label="Close deletion dialog"
            disabled={isSubmitting}
            onClick={handleClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-40"
          >
            <X
              size={22}
              aria-hidden="true"
            />
          </button>
        </div>

        <p
          id={descriptionId}
          className="mt-5 text-sm text-slate-600"
        >
          Are you sure you want to permanently
          delete this event?
        </p>

        <div className="mt-5 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="break-words font-semibold text-slate-900">
            {event.name}
          </h3>

          <p className="break-words text-sm text-slate-500">
            {event.eventCode}
          </p>

          <div className="flex items-start gap-2 text-sm text-slate-600">
            <MapPin
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />

            <span className="break-words">
              {event.venue}
            </span>
          </div>

          <div className="flex items-start gap-2 text-sm text-slate-600">
            <CalendarDays
              className="mt-0.5 h-4 w-4 shrink-0"
              aria-hidden="true"
            />

            <span>
              {formatDateTime(event.dateTime)}
            </span>
          </div>

          <div className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-3 text-sm">
            <span className="text-slate-600">
              Available seats
            </span>

            <strong className="text-slate-900">
              {event.availableSeats}
            </strong>
          </div>
        </div>

        <div className="mt-4 space-y-2 text-sm text-red-700">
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
            Deleting event. Please wait...
          </p>
        )}

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            ref={keepButtonRef}
            type="button"
            disabled={isSubmitting}
            onClick={handleClose}
            className="rounded-xl border border-slate-300 px-4 py-3 font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 disabled:opacity-50"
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
            className="rounded-xl bg-red-700 px-4 py-3 font-semibold text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50"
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
