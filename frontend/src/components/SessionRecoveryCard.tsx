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
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 sm:px-6">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>

        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Unable to verify session
        </h1>

        <p
          role="alert"
          className="mt-2 text-sm leading-relaxed text-slate-600"
        >
          {message}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </button>

          <button
            type="button"
            onClick={onSignInAgain}
            className="inline-flex flex-1 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
          >
            Sign in again
          </button>
        </div>
      </section>
    </main>
  );
}
