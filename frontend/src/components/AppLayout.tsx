import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import {
  CalendarDays,
  LogOut,
  Menu,
  ShieldCheck,
  TicketCheck,
  X,
} from "lucide-react";

import { useAuth } from "../auth/useAuth";
import { BrandLogo } from "./BrandLogo";
import { Footer } from "./Footer";

function navLinkClassName({ isActive }: { isActive: boolean }) {
  return `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2 ${
    isActive
      ? "bg-[#6D28D9]/10 font-semibold text-[var(--color-brand-primary)]"
      : "font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-light)] hover:text-[var(--color-text-primary)]"
  }`;
}

function mobileNavLinkClassName({ isActive }: { isActive: boolean }) {
  return `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] ${
    isActive
      ? "bg-[#6D28D9]/10 font-semibold text-[var(--color-brand-primary)]"
      : "font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-light)]"
  }`;
}

export function AppLayout() {
  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const isAdmin = user?.role === "ADMIN";
  const userInitial = user?.name?.trim().charAt(0).toUpperCase() || "U";

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-surface-light)] text-[var(--color-text-primary)]">
      <header className="sticky top-0 z-20 border-b border-[var(--color-border-subtle)] bg-white/95 shadow-[0_1px_2px_rgba(16,13,28,0.04)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-6">
            <Link
              to="/"
              className="flex shrink-0 items-center rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2"
            >
              <BrandLogo tone="light" size="sm" />
            </Link>

            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-1 md:flex"
            >
              <NavLink to="/" end className={navLinkClassName}>
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                <span>Events</span>
              </NavLink>

              <NavLink to="/bookings" className={navLinkClassName}>
                <TicketCheck className="h-4 w-4" aria-hidden="true" />
                <span>My Bookings</span>
              </NavLink>

              {isAdmin && (
                <NavLink to="/admin" className={navLinkClassName}>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Admin</span>
                </NavLink>
              )}
            </nav>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {user && (
              <div className="flex items-center gap-2.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-surface-light)] py-1 pl-1.5 pr-3.5">
                <span
                  aria-hidden="true"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-brand-primary)] text-xs font-bold text-white"
                >
                  {userInitial}
                </span>
                <div className="text-left leading-tight">
                  <p className="text-xs font-semibold text-[var(--color-text-primary)]">
                    {user.name}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-secondary)]">
                    {user.email}
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-white px-3.5 py-2 text-sm font-medium text-[var(--color-text-primary)] shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] focus:ring-offset-2"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((previous) => !previous)}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={
              isMobileMenuOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-[var(--color-border-subtle)] bg-white p-2 text-[var(--color-text-primary)] hover:bg-[var(--color-surface-light)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)] md:hidden"
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {isMobileMenuOpen && (
          <div
            id="mobile-navigation"
            className="border-t border-[var(--color-border-subtle)] bg-white px-4 py-4 md:hidden"
          >
            <nav
              aria-label="Mobile navigation"
              className="flex flex-col gap-1"
            >
              <NavLink
                to="/"
                end
                onClick={() => setIsMobileMenuOpen(false)}
                className={mobileNavLinkClassName}
              >
                <CalendarDays className="h-4 w-4" aria-hidden="true" />
                <span>Events</span>
              </NavLink>

              <NavLink
                to="/bookings"
                onClick={() => setIsMobileMenuOpen(false)}
                className={mobileNavLinkClassName}
              >
                <TicketCheck className="h-4 w-4" aria-hidden="true" />
                <span>My Bookings</span>
              </NavLink>

              {isAdmin && (
                <NavLink
                  to="/admin"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={mobileNavLinkClassName}
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Admin</span>
                </NavLink>
              )}
            </nav>

            <div className="mt-4 border-t border-[var(--color-border-subtle)] pt-4">
              {user && (
                <div className="mb-3 flex items-center gap-3 px-2">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-primary)] text-xs font-bold text-white"
                  >
                    {userInitial}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[var(--color-text-primary)]">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-[var(--color-text-secondary)]">
                      {user.email}
                    </p>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  logout();
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-white px-3.5 py-2 text-sm font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-surface-light)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand-secondary)]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Log out</span>
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>

      <Footer isAdmin={isAdmin} />
    </div>
  );
}
