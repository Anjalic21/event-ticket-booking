import { AlertCircle, RefreshCw } from "lucide-react";

interface SessionRecoveryCardProps {
  message: string;
  onRetry: () => void;
  onSignInAgain: () => void;
}

export function SessionRecoveryCard({
  message,
  onRetry,
  onSignInAgain,
}: SessionRecoveryCardProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--color-surface-light)] px-4 py-12 sm:px-6">
      <section className="w-full max-w-md rounded-2xl border border-[var(--color-border-subtle)] bg-white p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-[var(--color-status-warning)]">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>

        <h1 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)]">
          Unable to verify session
        </h1>

        <p
          role="alert"
          className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]"
        >
          {message}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--color-brand-primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-brand-primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 motion-reduce:transition-none"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </button>

          <button
            type="button"
            onClick={onSignInAgain}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-[var(--color-border-subtle)] bg-white px-4 py-2.5 text-sm font-medium text-[var(--color-text-primary)] shadow-xs transition-colors hover:bg-[var(--color-surface-light)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 motion-reduce:transition-none"
          >
            Sign in again
          </button>
        </div>
      </section>
    </main>
  );
}
