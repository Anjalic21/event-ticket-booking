import { BrandLogo } from "./BrandLogo";
import { RouterLink } from "./RouterLink";

export interface FooterProps {
  isAdmin?: boolean;
}

export function Footer({ isAdmin = false }: FooterProps) {
  return (
    <footer className="mt-auto border-t border-white/10 bg-[var(--color-surface-dark)] text-[var(--color-text-on-dark)]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm space-y-3">
            <BrandLogo tone="dark" size="sm" showTagline />
            <p className="text-sm leading-relaxed text-[var(--color-text-muted-on-dark)]">
              Curated live concerts, conferences, sports, and cultural
              experiences in one place.
            </p>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm font-medium"
          >
            <RouterLink
              to="/"
              className="text-[var(--color-text-muted-on-dark)] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-secondary)] motion-reduce:transition-none"
            >
              Explore Events
            </RouterLink>

            <RouterLink
              to="/bookings"
              className="text-[var(--color-text-muted-on-dark)] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-secondary)] motion-reduce:transition-none"
            >
              My Bookings
            </RouterLink>

            {isAdmin && (
              <RouterLink
                to="/admin"
                className="text-[var(--color-text-muted-on-dark)] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-secondary)] motion-reduce:transition-none"
              >
                Manage Events
              </RouterLink>
            )}
          </nav>
        </div>

        <div className="mt-8 border-t border-white/10 pt-6 text-xs text-[var(--color-text-muted-on-dark)]">
          <p>Crafted for unforgettable live experiences.</p>
        </div>
      </div>
    </footer>
  );
}
