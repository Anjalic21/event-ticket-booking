import { Link } from "react-router-dom";
import { ArrowLeft, Ticket } from "lucide-react";

import { useAuth } from "../auth/useAuth";

export function NotFoundPage() {
  const { isAuthenticated } = useAuth();
  const destination = isAuthenticated ? "/" : "/login";
  const label = isAuthenticated ? "Back to Events" : "Back to Sign in";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 sm:px-6">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Ticket className="h-6 w-6" aria-hidden="true" />
        </div>

        <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
          404
        </p>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Page not found
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          The page you requested could not be found or may have moved.
        </p>

        <div className="mt-6">
          <Link
            to={destination}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{label}</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
