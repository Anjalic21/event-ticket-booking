import type { MouseEvent } from "react";
import { ArrowDown, Sparkles, TicketCheck } from "lucide-react";

import { EVENTORA_MEDIA } from "../events/eventVisuals";
import { RouterLink } from "./RouterLink";

export interface HeroBannerProps {
  exploreHref?: string;
  onExploreClick?: () => void;
}

export function HeroBanner({
  exploreHref = "#discover-events",
  onExploreClick,
}: HeroBannerProps) {
  function handleExploreClick(event: MouseEvent<HTMLAnchorElement>) {
    if (!onExploreClick) {
      return;
    }

    event.preventDefault();
    onExploreClick();
  }

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden rounded-[var(--radius-hero)] bg-[var(--color-surface-dark)] shadow-lg"
    >
      <img
        src={EVENTORA_MEDIA.heroFestival}
        alt=""
        aria-hidden="true"
        loading="eager"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-[72%_center] md:object-center"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#100D1C]/95 via-[#100D1C]/75 to-[#100D1C]/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#100D1C]/85 via-transparent to-[#100D1C]/35"
      />

      <div className="relative z-10 flex min-h-[340px] flex-col justify-end p-6 sm:min-h-[410px] sm:p-10 lg:min-h-[450px] lg:p-12">
        <div className="max-w-xl space-y-4">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#E2DCF8] backdrop-blur-xs">
            <Sparkles
              className="h-3.5 w-3.5 text-[#EC4899]"
              aria-hidden="true"
            />
            <span>DISCOVER • BOOK • EXPERIENCE</span>
          </p>

          <h1
            id="hero-heading"
            className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl"
          >
            Life is better live.
          </h1>

          <p className="text-sm leading-relaxed text-[#E2DCF8] sm:text-base">
            From electrifying concerts to inspiring conferences. Discover
            unforgettable events and make memories that last.
          </p>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
            <a
              href={exploreHref}
              onClick={handleExploreClick}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[var(--color-brand-primary)] px-6 py-3 text-sm font-semibold text-white shadow-md transition-colors hover:bg-[var(--color-brand-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
            >
              <span>Explore Events</span>
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>

            <RouterLink
              to="/bookings"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
            >
              <TicketCheck className="h-4 w-4" aria-hidden="true" />
              <span>My Bookings</span>
            </RouterLink>
          </div>
        </div>
      </div>
    </section>
  );
}
