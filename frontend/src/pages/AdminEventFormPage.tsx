import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

interface AdminEventFormPageProps {
  mode: "create" | "edit";
}

export function AdminEventFormPage({ mode }: AdminEventFormPageProps) {
  const { id } = useParams<{ id: string }>();
  const isEdit = mode === "edit";

  return (
    <section className="space-y-6">
      <div>
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:underline"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Manage Events</span>
        </Link>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          {isEdit ? "Edit Event" : "Create Event"}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {isEdit
            ? `Update details for event ${id ?? ""}.`
            : "Add a new upcoming event to the catalog."}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <p className="text-sm text-slate-600">
          The event form will be implemented in the administrator milestone.
        </p>
      </div>
    </section>
  );
}
