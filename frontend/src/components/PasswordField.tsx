import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordFieldProps {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  placeholder?: string;
  hint?: string;
  error?: string;
  disabled?: boolean;
  showLabel?: string;
  hideLabel?: string;
}

export function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  hint,
  error,
  disabled = false,
  showLabel = "Show password",
  hideLabel = "Hide password",
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy =
    [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-[var(--color-text-primary)]"
      >
        {label}
      </label>

      <div className="relative mt-1.5">
        <input
          id={id}
          name={name}
          type={isVisible ? "text" : "password"}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`block min-h-[44px] w-full rounded-xl border bg-[var(--color-surface-light)] py-2.5 pl-3.5 pr-12 text-sm text-[var(--color-text-primary)] placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none ${
            error
              ? "border-red-300 focus:border-[var(--color-status-error)] focus:ring-red-200"
              : "border-[var(--color-border-subtle)] focus:border-[var(--color-brand-secondary)] focus:ring-[var(--color-brand-secondary)]/25"
          }`}
        />

        <button
          type="button"
          onClick={() => setIsVisible((previous) => !previous)}
          aria-pressed={isVisible}
          className="absolute inset-y-0 right-0 flex min-w-[44px] items-center justify-center rounded-r-xl text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[var(--color-brand-secondary)] motion-reduce:transition-none"
        >
          <span className="sr-only">
            {isVisible ? hideLabel : showLabel}
          </span>
          {isVisible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {hint && (
        <p
          id={hintId}
          className="mt-1.5 text-xs text-[var(--color-text-secondary)]"
        >
          {hint}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          className="mt-1.5 text-sm font-medium text-[var(--color-status-error)]"
        >
          {error}
        </p>
      )}
    </div>
  );
}
