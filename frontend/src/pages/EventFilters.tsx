import { Filter, X } from "lucide-react";
import type { FilterFormValues, FilterValidationErrors } from "./eventFilterValidation";

interface EventFiltersProps {
  values: FilterFormValues;
  errors: FilterValidationErrors;
  onChange: (field: keyof FilterFormValues, value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
}

export function EventFilters({
  values,
  errors,
  onChange,
  onSubmit,
  onClear,
}: EventFiltersProps) {
  const hasErrors = Object.keys(errors).length > 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex items-center gap-2">
        <Filter className="h-4 w-4 text-indigo-500" aria-hidden="true" />
        <h2 className="text-sm font-semibold text-slate-700">Filter Events</h2>
      </div>

      {hasErrors && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <ul className="list-inside list-disc space-y-1">
            {errors.name && <li id="error-name">{errors.name}</li>}
            {errors.venue && <li id="error-venue">{errors.venue}</li>}
            {errors.category && <li id="error-category">{errors.category}</li>}
            {errors.dateRange && <li id="error-dateRange">{errors.dateRange}</li>}
            {errors.minPrice && <li id="error-minPrice">{errors.minPrice}</li>}
            {errors.maxPrice && <li id="error-maxPrice">{errors.maxPrice}</li>}
            {errors.priceRange && <li id="error-priceRange">{errors.priceRange}</li>}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {/* Name */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-name" className="text-xs font-medium text-slate-600">
            Name
          </label>
          <input
            id="filter-name"
            type="text"
            value={values.name}
            onChange={(e) => onChange("name", e.target.value)}
            placeholder="Event name"
            aria-describedby={errors.name ? "error-name" : undefined}
            aria-invalid={!!errors.name}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {/* Venue */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-venue" className="text-xs font-medium text-slate-600">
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
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {/* Category */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-category" className="text-xs font-medium text-slate-600">
            Category
          </label>
          <input
            id="filter-category"
            type="text"
            value={values.category}
            onChange={(e) => onChange("category", e.target.value)}
            placeholder="e.g. Music, Sports"
            aria-describedby={errors.category ? "error-category" : undefined}
            aria-invalid={!!errors.category}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {/* Start Date */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-startDate" className="text-xs font-medium text-slate-600">
            Start Date
          </label>
          <input
            id="filter-startDate"
            type="date"
            value={values.startDate}
            onChange={(e) => onChange("startDate", e.target.value)}
            aria-describedby={errors.dateRange ? "error-dateRange" : undefined}
            aria-invalid={!!errors.dateRange}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {/* End Date */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-endDate" className="text-xs font-medium text-slate-600">
            End Date
          </label>
          <input
            id="filter-endDate"
            type="date"
            value={values.endDate}
            onChange={(e) => onChange("endDate", e.target.value)}
            aria-describedby={errors.dateRange ? "error-dateRange" : undefined}
            aria-invalid={!!errors.dateRange}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {/* Min Price */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-minPrice" className="text-xs font-medium text-slate-600">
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
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>

        {/* Max Price */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-maxPrice" className="text-xs font-medium text-slate-600">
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
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onSubmit}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <Filter className="h-3.5 w-3.5" aria-hidden="true" />
          Apply Filters
        </button>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Clear Filters
        </button>
      </div>
    </div>
  );
}
