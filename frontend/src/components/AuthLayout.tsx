import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";

import { BrandLogo } from "./BrandLogo";
import { EVENTORA_MEDIA } from "../events/eventVisuals";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <main className="flex min-h-screen flex-col bg-white lg:grid lg:grid-cols-[minmax(0,46%)_minmax(0,54%)]">
      <aside
        aria-label="Eventora showcase"
        className="relative flex flex-col justify-between overflow-hidden bg-[var(--color-surface-dark)] px-5 py-6 text-white sm:px-8 sm:py-8 lg:min-h-screen lg:px-12 lg:py-12"
      >
        <img
          src={EVENTORA_MEDIA.authExperience}
          alt=""
          aria-hidden="true"
          decoding="async"
          fetchPriority="high"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#100D1C]/88 via-[#100D1C]/48 to-[#100D1C]/92"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(139,92,246,0.28),transparent_58%)]"
        />

        <div className="relative z-10">
          <BrandLogo tone="dark" size="md" />
        </div>

        <div className="relative z-10 mt-6 space-y-2.5 sm:mt-8 lg:mt-auto lg:max-w-md lg:space-y-4">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E2DCF8] backdrop-blur-xs">
            <Sparkles
              className="h-3 w-3 shrink-0 text-[#EC4899]"
              aria-hidden="true"
            />
            <span>DISCOVER • BOOK • EXPERIENCE</span>
          </p>

          <p className="font-display text-xl font-extrabold leading-tight tracking-tight text-white sm:text-2xl lg:text-4xl">
            Great moments start here.
          </p>

          <p className="max-w-sm text-xs leading-relaxed text-[#E2DCF8] sm:text-sm lg:text-base">
            Discover extraordinary experiences. Make unforgettable memories.
          </p>
        </div>
      </aside>

      <section className="flex flex-1 flex-col justify-center bg-white px-5 py-8 sm:px-8 sm:py-12 lg:px-14 lg:py-16">
        <div className="mx-auto w-full max-w-[420px]">
          <header className="mb-7 space-y-2">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-3xl">
              {title}
            </h1>

            <p className="text-sm leading-relaxed text-[var(--color-text-secondary)] sm:text-base">
              {subtitle}
            </p>
          </header>

          {children}

          {footer && (
            <div className="mt-7 border-t border-[var(--color-border-subtle)] pt-5 text-center text-sm text-[var(--color-text-secondary)]">
              {footer}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
