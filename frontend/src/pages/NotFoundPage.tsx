import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { BrandLogo } from "../components/BrandLogo";

export function NotFoundPage() {
  const { isAuthenticated } = useAuth();
  const destination = isAuthenticated ? "/" : "/login";
  const label = isAuthenticated ? "Back to Events" : "Back to Sign in";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--color-surface-light)] px-4 py-12 sm:px-6">
      <section className="w-full max-w-md rounded-2xl border border-[var(--color-border-subtle)] bg-white p-8 text-center shadow-[var(--shadow-card)]">
        <div className="mb-6 flex justify-center">
          <BrandLogo tone="light" size="md" />
        </div>

        <p className="inline-flex rounded-full bg-[#6D28D9]/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-[var(--color-brand-primary)]">
          404
        </p>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--color-text-primary)]">
          Page not found
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-[var(--color-text-secondary)]">
          The page you requested could not be found or may have moved.
        </p>

        <div className="mt-6">
          <Link
            to={destination}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--color-brand-primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-brand-primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 motion-reduce:transition-none"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{label}</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
