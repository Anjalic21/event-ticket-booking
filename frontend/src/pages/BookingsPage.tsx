import { TicketCheck } from "lucide-react";

export function BookingsPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Review your ticket reservations and manage upcoming bookings.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <TicketCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-slate-900">
          Booking history coming next
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Your confirmed and cancelled bookings will be loaded from the API in a
          subsequent milestone.
        </p>
      </div>
    </section>
  );
}
