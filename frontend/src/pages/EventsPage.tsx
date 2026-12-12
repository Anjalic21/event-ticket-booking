import { CalendarDays } from "lucide-react";

export function EventsPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Upcoming Events
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Discover upcoming events and reserve your tickets.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <CalendarDays className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-slate-900">
          Event discovery coming next
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Upcoming events and search filters will be connected in the next
          milestone.
        </p>
      </div>
    </section>
  );
}
