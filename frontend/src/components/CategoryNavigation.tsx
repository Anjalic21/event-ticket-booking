import { Sparkles } from "lucide-react";

import {
  EVENTORA_MEDIA,
  resolveEventVisuals,
} from "../events/eventVisuals";

export interface CategoryNavigationProps {
  selectedCategory: string;
  disabled?: boolean;
  onSelectCategory: (category: string) => void;
}

const CATEGORY_TILES = [
  { label: "All Events", value: "" },
  { label: "Music", value: "Music" },
  { label: "Technology", value: "Technology" },
  { label: "Sports", value: "Sports" },
  { label: "Art", value: "Art" },
  { label: "Comedy", value: "Comedy" },
  { label: "Theatre", value: "Theatre" },
  { label: "Education", value: "Education" },
] as const;

export function CategoryNavigation({
  selectedCategory,
  disabled = false,
  onSelectCategory,
}: CategoryNavigationProps) {
  const normalizedSelected = selectedCategory.trim().toLowerCase();

  return (
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-display text-lg font-bold tracking-tight text-[var(--color-text-primary)]">
          Explore by category
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
        {CATEGORY_TILES.map((tile) => {
          const isAll = tile.value === "";
          const visuals = resolveEventVisuals(tile.value);
          const Icon = isAll ? Sparkles : visuals.icon;
          const imageSrc = isAll
            ? EVENTORA_MEDIA.heroDiscovery
            : visuals.posterSrc;
          const isSelected = normalizedSelected === tile.value.toLowerCase();

          return (
            <button
              key={tile.label}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              onClick={() => onSelectCategory(tile.value)}
              className={`group relative flex h-24 w-full flex-col justify-between overflow-hidden rounded-2xl border p-3 text-left transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand-secondary)] disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none sm:h-26 ${
                isSelected
                  ? "border-[var(--color-brand-primary)] ring-2 ring-[var(--color-brand-primary)] ring-offset-2"
                  : "border-[var(--color-border-subtle)] hover:-translate-y-0.5 hover:border-[var(--color-brand-secondary)] motion-reduce:hover:translate-y-0"
              }`}
            >
              <img
                src={imageSrc}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              />

              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${
                  isSelected
                    ? "from-[#100D1C]/90 via-[#6D28D9]/45 to-[#100D1C]/30"
                    : "from-[#100D1C]/90 via-[#100D1C]/45 to-[#100D1C]/20"
                }`}
              />

              <span className="relative z-10 flex items-center justify-between">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/15 text-white backdrop-blur-xs">
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full bg-[#EC4899] ring-2 ring-white/80"
                  />
                )}
              </span>

              <span className="relative z-10 font-display text-xs font-semibold tracking-tight text-white sm:text-sm">
                {tile.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
