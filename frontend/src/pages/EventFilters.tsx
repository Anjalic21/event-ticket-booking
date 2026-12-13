import { useId, useState, type FormEvent } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

import type {
  FilterFormValues,
  FilterValidationErrors,
} from "./eventFilterValidation";

interface EventFiltersProps {
  values: FilterFormValues;
  appliedValues?: FilterFormValues;
  errors: FilterValidationErrors;
  onChange: (field: keyof FilterFormValues, value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export function EventFilters({
  values,
  appliedValues,
  errors,
  onChange,
  onSubmit,
  onClear,
}: EventFiltersProps) {
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const panelId = useId();

  const hasErrors = Object.keys(errors).length > 0;
  const hasAdvancedErrors = Boolean(
    errors.venue ||
      errors.category ||
      errors.dateRange ||
      errors.minPrice ||
      errors.maxPrice ||
      errors.priceRange
  );

  const showAdvanced = isAdvancedOpen || hasAdvancedErrors;

  const activeAdvancedCount = [
    values.venue.trim(),
    values.category.trim(),
    values.startDate.trim(),
    values.endDate.trim(),
    values.minPrice.trim(),
    values.maxPrice.trim(),
  ].filter(Boolean).length;

  const summaryChips = appliedValues
    ? [
        appliedValues.name.trim()
          ? `Name: ${appliedValues.name.trim()}`
          : null,
        appliedValues.venue.trim()
          ? `Venue: ${appliedValues.venue.trim()}`
          : null,
        appliedValues.category.trim()
          ? `Category: ${appliedValues.category.trim()}`
          : null,
        appliedValues.startDate.trim()
          ? `From: ${appliedValues.startDate.trim()}`
          : null,
        appliedValues.endDate.trim()
          ? `To: ${appliedValues.endDate.trim()}`
          : null,
        appliedValues.minPrice.trim() !== ""
          ? `Min Price: ${appliedValues.minPrice.trim()}`
          : null,
        appliedValues.maxPrice.trim() !== ""
          ? `Max Price: ${appliedValues.maxPrice.trim()}`
          : null,
      ].filter((chip): chip is string => chip !== null)
    : [];

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      noValidate
      className="rounded-2xl border border-[var(--color-border-subtle)] bg-white p-4 shadow-[var(--shadow-card)] sm:p-5"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative min-w-0 flex-1">
          <label htmlFor="filter-name" className="sr-only">
            Name
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-secondary)]"
            aria-hidden="true"
          />
          <input
            id="filter-name"
            type="text"
            value={values.name}
            onChange={(e) => onChange("name", e.target.value)}
            placeholder="What experience are you looking for?"
            aria-describedby={errors.name ? "error-name" : undefined}
            aria-invalid={!!errors.name}
            className="min-h-[44px] w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-light)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-brand-secondary)] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)]/25"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--color-brand-primary)] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-brand-primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 motion-reduce:transition-none sm:flex-none"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Apply Filters</span>
          </button>

          <button
            type="button"
            aria-expanded={showAdvanced}
            aria-controls={panelId}
            onClick={() => setIsAdvancedOpen((prev) => !prev)}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 motion-reduce:transition-none ${
              showAdvanced
                ? "border-[var(--color-brand-primary)] bg-[#6D28D9]/10 text-[var(--color-brand-primary)]"
                : "border-[var(--color-border-subtle)] bg-white text-[var(--color-text-primary)] hover:bg-[var(--color-surface-light)]"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Advanced Filters</span>
            {activeAdvancedCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-brand-primary)] px-1.5 text-[11px] font-bold text-white">
                {activeAdvancedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onClear}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border-subtle)] bg-white px-4 py-2.5 text-sm font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface-light)] hover:text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 motion-reduce:transition-none"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Clear Filters</span>
          </button>
        </div>
      </div>

      {hasErrors && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <ul className="list-inside list-disc space-y-1">
            {errors.name && <li id="error-name">{errors.name}</li>}
            {errors.venue && <li id="error-venue">{errors.venue}</li>}
            {errors.category && <li id="error-category">{errors.category}</li>}
            {errors.dateRange && (
              <li id="error-dateRange">{errors.dateRange}</li>
            )}
            {errors.minPrice && <li id="error-minPrice">{errors.minPrice}</li>}
            {errors.maxPrice && <li id="error-maxPrice">{errors.maxPrice}</li>}
            {errors.priceRange && (
              <li id="error-priceRange">{errors.priceRange}</li>
            )}
          </ul>
        </div>
      )}

      {showAdvanced && (
        <div
          id={panelId}
          className="mt-4 grid grid-cols-1 gap-4 border-t border-[var(--color-border-subtle)] pt-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="filter-venue"
              className="text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Venue
            </label>
            <input
              id="filter-venue"
              type="text"
              value={values.venue}
              onChange={(e) => onChange("venue", e.target.value)}
              placeholder="Venue name"
              aria-describedby={errors.venue ? "error-venue" : undefined}
              aria-invalid={!!errors.venue}
              className="min-h-[40px] rounded-xl border border-[var(--color-border-subtle)] bg-white px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-slate-400 focus:border-[var(--color-brand-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)]/25"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="filter-category"
              className="text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Category
            </label>
            <input
              id="filter-category"
              type="text"
              value={values.category}
              onChange={(e) => onChange("category", e.target.value)}
              placeholder="e.g. Music, Sports, Culinary"
              aria-describedby={errors.category ? "error-category" : undefined}
              aria-invalid={!!errors.category}
              className="min-h-[40px] rounded-xl border border-[var(--color-border-subtle)] bg-white px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-slate-400 focus:border-[var(--color-brand-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)]/25"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="filter-startDate"
              className="text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Start Date
            </label>
            <input
              id="filter-startDate"
              type="date"
              value={values.startDate}
              onChange={(e) => onChange("startDate", e.target.value)}
              aria-describedby={errors.dateRange ? "error-dateRange" : undefined}
              aria-invalid={!!errors.dateRange}
              className="min-h-[40px] rounded-xl border border-[var(--color-border-subtle)] bg-white px-3 py-2 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-brand-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)]/25"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="filter-endDate"
              className="text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              End Date
            </label>
            <input
              id="filter-endDate"
              type="date"
              value={values.endDate}
              onChange={(e) => onChange("endDate", e.target.value)}
              aria-describedby={errors.dateRange ? "error-dateRange" : undefined}
              aria-invalid={!!errors.dateRange}
              className="min-h-[40px] rounded-xl border border-[var(--color-border-subtle)] bg-white px-3 py-2 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-brand-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)]/25"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="filter-minPrice"
              className="text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Minimum Price
            </label>
            <input
              id="filter-minPrice"
              type="text"
              inputMode="decimal"
              value={values.minPrice}
              onChange={(e) => onChange("minPrice", e.target.value)}
              placeholder="0.00"
              aria-describedby={
                errors.minPrice
                  ? "error-minPrice"
                  : errors.priceRange
                  ? "error-priceRange"
                  : undefined
              }
              aria-invalid={!!(errors.minPrice || errors.priceRange)}
              className="min-h-[40px] rounded-xl border border-[var(--color-border-subtle)] bg-white px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-slate-400 focus:border-[var(--color-brand-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)]/25"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="filter-maxPrice"
              className="text-xs font-semibold text-[var(--color-text-secondary)]"
            >
              Maximum Price
            </label>
            <input
              id="filter-maxPrice"
              type="text"
              inputMode="decimal"
              value={values.maxPrice}
              onChange={(e) => onChange("maxPrice", e.target.value)}
              placeholder="9999999999.99"
              aria-describedby={
                errors.maxPrice
                  ? "error-maxPrice"
                  : errors.priceRange
                  ? "error-priceRange"
                  : undefined
              }
              aria-invalid={!!(errors.maxPrice || errors.priceRange)}
              className="min-h-[40px] rounded-xl border border-[var(--color-border-subtle)] bg-white px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-slate-400 focus:border-[var(--color-brand-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)]/25"
            />
          </div>
        </div>
      )}

      {summaryChips.length > 0 && (
        <div
          aria-label="Applied filters"
          className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3"
        >
          <span className="text-xs font-medium text-[var(--color-text-secondary)]">
            Active:
          </span>
          {summaryChips.map((chip) => (
            <span
              key={chip}
              className="rounded-full bg-[var(--color-surface-light)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-primary)] ring-1 ring-[var(--color-border-subtle)]"
            >
              {chip}
            </span>
          ))}
        </div>
      )}
    </form>
  );
}
