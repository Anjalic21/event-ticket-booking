import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";

import { useAuth } from "../auth/useAuth";
import {
  getErrorMessage,
  validateLoginForm,
  type LoginFormErrors,
} from "../auth/auth.validation";
import { AuthLayout } from "../components/AuthLayout";
import { PasswordField } from "../components/PasswordField";
import { SessionRecoveryCard } from "../components/SessionRecoveryCard";

interface LoginLocationState {
  registrationSuccess?: string;
}

export function LoginPage() {
  const {
    isAuthenticated,
    isLoading,
    sessionError,
    sessionExpiredMessage,
    login,
    logout,
    retrySession,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const locationState = location.state as LoginLocationState | null;
  const [registrationBanner, setRegistrationBanner] = useState(
    () => locationState?.registrationSuccess ?? ""
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState<LoginFormErrors>({});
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
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm font-medium text-slate-600 shadow-xs"
        >
          <Loader2
            className="h-4 w-4 animate-spin text-indigo-600"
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
        onSignInAgain={logout}
      />
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submittingRef.current) {
      return;
    }

    const errors = validateLoginForm({ email, password });
    setFieldErrors(errors);
    setSubmitError("");
    setRegistrationBanner("");

    if (Object.keys(errors).length > 0) {
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      const authenticated = await login({
        email: email.trim(),
        password,
      });

      if (!isMountedRef.current || !authenticated) {
        return;
      }

      navigate("/", { replace: true });
    } catch (error) {
      if (!isMountedRef.current) {
        return;
      }

      setSubmitError(
        getErrorMessage(error, "Unable to sign in. Please try again.")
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
      title="Welcome back"
      subtitle="Sign in to browse upcoming events and manage your bookings."
      footer={
        <>
          New here?{" "}
          <Link
            to="/register"
            className="font-semibold text-indigo-600 hover:text-indigo-500 focus:outline-none focus:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      {registrationBanner && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
            aria-hidden="true"
          />
          <span>{registrationBanner}</span>
        </div>
      )}

      {(submitError || sessionExpiredMessage) && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <span>{submitError || sessionExpiredMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-medium text-slate-700"
          >
            Email address
          </label>
          <input
            id="login-email"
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
              fieldErrors.email ? "login-email-error" : undefined
            }
            className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              fieldErrors.email
                ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-200"
            }`}
          />
          {fieldErrors.email && (
            <p id="login-email-error" className="mt-1.5 text-sm text-red-600">
              {fieldErrors.email}
            </p>
          )}
        </div>

        <PasswordField
          id="login-password"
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
          autoComplete="current-password"
          placeholder="Enter your password"
          error={fieldErrors.password}
          disabled={isSubmitting}
        />

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60"
        >
          {isSubmitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>{isSubmitting ? "Signing in..." : "Sign in"}</span>
        </button>
      </form>
    </AuthLayout>
  );
}
