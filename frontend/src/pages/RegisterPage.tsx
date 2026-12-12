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
      title="Create your account"
      subtitle="Register to discover events and book tickets."
      footer={
        <>
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-semibold text-indigo-600 hover:text-indigo-500 focus:outline-none focus:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      {submitError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        >
          <AlertCircle
            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
            aria-hidden="true"
          />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="register-name"
            className="block text-sm font-medium text-slate-700"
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
            className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              fieldErrors.name
                ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-200"
            }`}
          />
          {fieldErrors.name && (
            <p id="register-name-error" className="mt-1.5 text-sm text-red-600">
              {fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block text-sm font-medium text-slate-700"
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
            className={`mt-1.5 block w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              fieldErrors.email
                ? "border-red-300 focus:border-red-500 focus:ring-red-200"
                : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-200"
            }`}
          />
          {fieldErrors.email && (
            <p
              id="register-email-error"
              className="mt-1.5 text-sm text-red-600"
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
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-60"
        >
          {isSubmitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>{isSubmitting ? "Creating account..." : "Create account"}</span>
        </button>
      </form>
    </AuthLayout>
  );
}
