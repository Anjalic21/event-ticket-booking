export interface EventSkeletonGridProps {
  count?: number;
}

export function EventSkeletonGrid({ count = 6 }: EventSkeletonGridProps) {
  return (
    <div className="space-y-4">
      <div
        role="status"
        className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-secondary)]"
      >
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--color-brand-primary)] motion-reduce:animate-none"
        />
        <span>Loading events…</span>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="flex flex-col overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-white shadow-[var(--shadow-card)]"
          >
            <div className="aspect-[3/2] w-full animate-pulse bg-slate-200 motion-reduce:animate-none" />

            <div className="flex flex-1 flex-col gap-3 p-5">
              <div className="h-5 w-3/4 animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none" />
              <div className="h-3 w-1/3 animate-pulse rounded-md bg-slate-100 motion-reduce:animate-none" />

              <div className="space-y-2 pt-2">
                <div className="h-3.5 w-2/3 animate-pulse rounded-md bg-slate-100 motion-reduce:animate-none" />
                <div className="h-3.5 w-1/2 animate-pulse rounded-md bg-slate-100 motion-reduce:animate-none" />
              </div>

              <div className="mt-auto flex items-end justify-between border-t border-slate-100 pt-4">
                <div className="h-6 w-20 animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none" />
                <div className="h-6 w-12 animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none" />
              </div>

              <div className="h-11 w-full animate-pulse rounded-xl bg-slate-200 motion-reduce:animate-none" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
