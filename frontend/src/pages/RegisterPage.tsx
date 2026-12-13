import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AlertCircle, Loader2 } from "lucide-react";

import { register as registerRequest } from "../auth/auth.api";
import { useAuth } from "../auth/useAuth";
import {
  getErrorMessage,
  validateRegisterForm,
  type RegisterFormErrors,
} from "../auth/auth.validation";
import { AuthLayout } from "../components/AuthLayout";
import { PasswordField } from "../components/PasswordField";
import { SessionRecoveryCard } from "../components/SessionRecoveryCard";

export function RegisterPage() {
  const {
    isAuthenticated,
    isLoading,
    sessionError,
    logout,
    retrySession,
  } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<RegisterFormErrors>({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  if (isLoading && !isSubmitting) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--color-surface-light)] p-6">
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-2xl border border-[var(--color-border-subtle)] bg-white px-5 py-3.5 text-sm font-medium text-[var(--color-text-secondary)] shadow-[var(--shadow-card)]"
        >
          <Loader2
            className="h-4 w-4 animate-spin text-[var(--color-brand-primary)] motion-reduce:animate-none"
            aria-hidden="true"
          />
          <span>Checking session...</span>
        </div>
      </main>
    );
  }

  if (sessionError) {
    return (
      <SessionRecoveryCard
        message={sessionError}
        onRetry={() => {
          void retrySession();
        }}
        onSignInAgain={() => {
          logout();
          navigate("/login", { replace: true });
        }}
      />
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    const errors = validateRegisterForm({
      name,
      email,
      password,
      confirmPassword,
    });
    setFieldErrors(errors);
    setSubmitError("");

    if (Object.keys(errors).length > 0) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await registerRequest({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      if (!isMountedRef.current) {
        return;
      }

      navigate("/login", {
        replace: true,
        state: {
          registrationSuccess:
            "Account created successfully. Please sign in.",
        },
      });
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }

      setSubmitError(
        getErrorMessage(error, "Unable to create account. Please try again.")
      );
    } finally {
      submittingRef.current = false;
      if (isMountedRef.current) {
        setIsSubmitting(false);
      }
    }
  }

  return (
    <AuthLayout
      title="Your next adventure starts here."
      subtitle="Create your Eventora account and discover experiences worth remembering."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-[var(--color-brand-primary)] transition-colors hover:text-[var(--color-brand-primary-hover)] focus:outline-none focus:underline motion-reduce:transition-none"
          >
            Sign in
          </Link>
        </>
      }
    >
      {submitError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-status-error)]"
            aria-hidden="true"
          />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label
            htmlFor="register-name"
            className="block text-sm font-semibold text-[var(--color-text-primary)]"
          >
            Full name
          </label>
          <input
            id="register-name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Jane Doe"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (fieldErrors.name) {
                setFieldErrors((previous) => ({
                  ...previous,
                  name: undefined,
                }));
              }
            }}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={
              fieldErrors.name ? "register-name-error" : undefined
            }
            className={`mt-1.5 block min-h-[44px] w-full rounded-xl border bg-[var(--color-surface-light)] px-3.5 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none ${
              fieldErrors.name
                ? "border-red-300 focus:border-[var(--color-status-error)] focus:ring-red-200"
                : "border-[var(--color-border-subtle)] focus:border-[var(--color-brand-secondary)] focus:ring-[var(--color-brand-secondary)]/25"
            }`}
          />
          {fieldErrors.name && (
            <p
              id="register-name-error"
              className="mt-1.5 text-sm font-medium text-[var(--color-status-error)]"
            >
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-sm font-semibold text-[var(--color-text-primary)]"
          >
            Email address
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (fieldErrors.email) {
                setFieldErrors((previous) => ({
                  ...previous,
                  email: undefined,
                }));
              }
            }}
            disabled={isSubmitting}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "register-email-error" : undefined
            }
            className={`mt-1.5 block min-h-[44px] w-full rounded-xl border bg-[var(--color-surface-light)] px-3.5 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-slate-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none ${
              fieldErrors.email
                ? "border-red-300 focus:border-[var(--color-status-error)] focus:ring-red-200"
                : "border-[var(--color-border-subtle)] focus:border-[var(--color-brand-secondary)] focus:ring-[var(--color-brand-secondary)]/25"
            }`}
          />
          {fieldErrors.email && (
            <p
              id="register-email-error"
              className="mt-1.5 text-sm font-medium text-[var(--color-status-error)]"
            >
              {fieldErrors.email}
            </p>
          )}
        </div>

        <PasswordField
          id="register-password"
          name="password"
          label="Password"
          value={password}
          onChange={(value) => {
            setPassword(value);
            if (fieldErrors.password) {
              setFieldErrors((previous) => ({
                ...previous,
                password: undefined,
              }));
            }
          }}
          autoComplete="new-password"
          placeholder="At least 8 characters"
          hint="Minimum 8 characters, up to 72 UTF-8 bytes."
          error={fieldErrors.password}
          disabled={isSubmitting}
          showLabel="Show password"
          hideLabel="Hide password"
        />

        <PasswordField
          id="register-confirm-password"
          name="confirmPassword"
          label="Confirm password"
          value={confirmPassword}
          onChange={(value) => {
            setConfirmPassword(value);
            if (fieldErrors.confirmPassword) {
              setFieldErrors((previous) => ({
                ...previous,
                confirmPassword: undefined,
              }));
            }
          }}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={fieldErrors.confirmPassword}
          disabled={isSubmitting}
          showLabel="Show confirm password"
          hideLabel="Hide confirm password"
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-brand-primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[var(--color-brand-primary-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 disabled:opacity-60 motion-reduce:transition-none"
        >
          {isSubmitting && (
            <Loader2
              className="h-4 w-4 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          )}
          <span>{isSubmitting ? "Creating account..." : "Create account"}</span>
        </button>
      </form>
    </AuthLayout>
  );
}
