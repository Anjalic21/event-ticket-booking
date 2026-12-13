import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { SessionRecoveryCard } from "../components/SessionRecoveryCard";

export function AdminRoute() {
  const {
    user,
    isAuthenticated,
    isLoading,
    sessionError,
    retrySession,
    logout,
  } = useAuth();

  if (isLoading) {
    return (
      <div
        role="status"
        className="flex min-h-screen items-center justify-center bg-[var(--color-surface-light)] text-sm font-medium text-[var(--color-text-secondary)]"
      >
        Loading...
      </div>
    );
  }

  if (!isAuthenticated && sessionError) {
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

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== "ADMIN") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
