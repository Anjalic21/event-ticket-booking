import type { EventSearchFilters } from "../types/event";

// ---------------------------------------------------------------------------
// Price validation
// ---------------------------------------------------------------------------

const PRICE_REGEX = /^\d+(\.\d{1,2})?$/;
const PRICE_MAX = 9999999999.99;

export function validatePrice(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (!PRICE_REGEX.test(trimmed)) return "Enter a valid price (e.g. 10 or 10.99).";
  const num = Number(trimmed);
  if (num < 0) return "Price must be 0 or greater.";
  if (num > PRICE_MAX) return `Price must not exceed ${PRICE_MAX}.`;
  return null;
}

// ---------------------------------------------------------------------------
// Date conversion
// ---------------------------------------------------------------------------

/**
 * Convert a date-only string (YYYY-MM-DD) to an ISO string representing
 * the start of that local calendar day (00:00:00.000 local time).
 * Returns null if the string is empty or the resulting date is invalid.
 */
export function toStartOfDay(dateStr: string): string | null {
  const trimmed = dateStr.trim();
  if (!trimmed) return null;

  const parts = trimmed.split("-");
  if (parts.length !== 3) return null;

  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }

  const d = new Date(year, month - 1, day, 0, 0, 0, 0);

  // Validate that the date components round-trip correctly (catches e.g. Feb 30)
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }

  return d.toISOString();
}

/**
 * Convert a date-only string (YYYY-MM-DD) to an ISO string representing
 * the end of that local calendar day (23:59:59.999 local time).
 * Returns null if the string is empty or the resulting date is invalid.
 */
export function toEndOfDay(dateStr: string): string | null {
  const trimmed = dateStr.trim();
  if (!trimmed) return null;

  const parts = trimmed.split("-");
  if (parts.length !== 3) return null;

  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);

  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return null;
  }

  const d = new Date(year, month - 1, day, 23, 59, 59, 999);

  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }

  return d.toISOString();
}

// ---------------------------------------------------------------------------
// Full form validation
// ---------------------------------------------------------------------------

export interface FilterFormValues {
  name: string;
  venue: string;
  category: string;
  startDate: string;
  endDate: string;
  minPrice: string;
  maxPrice: string;
}

export interface FilterValidationErrors {
  name?: string;
  venue?: string;
  category?: string;
  dateRange?: string;
  minPrice?: string;
  maxPrice?: string;
  priceRange?: string;
}

export function validateFilters(
  values: FilterFormValues
): FilterValidationErrors {
  const errors: FilterValidationErrors = {};

  if (values.name.trim().length > 200) {
    errors.name = "Name must not exceed 200 characters.";
  }
  if (values.venue.trim().length > 200) {
    errors.venue = "Venue must not exceed 200 characters.";
  }
  if (values.category.trim().length > 100) {
    errors.category = "Category must not exceed 100 characters.";
  }

  const minErr = validatePrice(values.minPrice);
  if (minErr) errors.minPrice = minErr;

  const maxErr = validatePrice(values.maxPrice);
  if (maxErr) errors.maxPrice = maxErr;

  // Cross-field price range check (only when both are individually valid)
  if (!errors.minPrice && !errors.maxPrice) {
    const minTrimmed = values.minPrice.trim();
    const maxTrimmed = values.maxPrice.trim();
    if (minTrimmed !== "" && maxTrimmed !== "") {
      if (Number(minTrimmed) > Number(maxTrimmed)) {
        errors.priceRange = "Minimum price must not exceed maximum price.";
      }
    }
  }

  // Date range check
  const startIso = toStartOfDay(values.startDate);
  const endIso = toEndOfDay(values.endDate);
  if (startIso && endIso && new Date(startIso) > new Date(endIso)) {
    errors.dateRange = "Start date must not be after end date.";
  }

  return errors;
}

/**
 * Build an EventSearchFilters object from validated form values.
 * Returns null if all filters are empty (caller should use listUpcomingEvents).
 */
export function buildFilters(
  values: FilterFormValues
): EventSearchFilters | null {
  const filters: EventSearchFilters = {};

  const name = values.name.trim();
  const venue = values.venue.trim();
  const category = values.category.trim();
  const minPrice = values.minPrice.trim();
  const maxPrice = values.maxPrice.trim();
  const startIso = toStartOfDay(values.startDate);
  const endIso = toEndOfDay(values.endDate);

  if (name) filters.name = name;
  if (venue) filters.venue = venue;
  if (category) filters.category = category;
  // Preserve "0" — Boolean("0") is true, but we check explicitly for non-empty
  if (minPrice !== "") filters.minPrice = minPrice;
  if (maxPrice !== "") filters.maxPrice = maxPrice;
  if (startIso) filters.startDate = startIso;
  if (endIso) filters.endDate = endIso;

  if (Object.keys(filters).length === 0) return null;
  return filters;
}
