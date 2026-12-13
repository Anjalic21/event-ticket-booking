export interface BrandLogoProps {
  tone?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: {
    badge: "h-8 w-8 rounded-lg",
    icon: "h-4 w-4",
    wordmark: "text-base",
    tagline: "text-[11px]",
  },
  md: {
    badge: "h-10 w-10 rounded-xl",
    icon: "h-5 w-5",
    wordmark: "text-xl",
    tagline: "text-xs",
  },
  lg: {
    badge: "h-12 w-12 rounded-2xl",
    icon: "h-6 w-6",
    wordmark: "text-2xl",
    tagline: "text-xs",
  },
} as const;

export function BrandLogo({
  tone = "light",
  size = "sm",
  showTagline = false,
  className = "",
}: BrandLogoProps) {
  const sizes = SIZE_CLASSES[size];
  const isDark = tone === "dark";

  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`.trim()}>
      <span
        className={`flex shrink-0 items-center justify-center bg-gradient-to-br from-[#6D28D9] via-[#8B5CF6] to-[#EC4899] text-white shadow-xs ${sizes.badge}`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className={sizes.icon}
        >
          <path
            d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v2.2a2.3 2.3 0 0 0 0 4.6v2.2A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5v-2.2a2.3 2.3 0 0 0 0-4.6V7.5Z"
            fill="currentColor"
            fillOpacity="0.22"
            stroke="currentColor"
            strokeWidth="1.75"
          />
          <path
            d="M12 8.2l1.05 2.35 2.55.3-1.92 1.72.55 2.53L12 13.8l-2.23 1.3.55-2.53-1.92-1.72 2.55-.3L12 8.2Z"
            fill="currentColor"
          />
        </svg>
      </span>

      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-bold tracking-tight after:content-['.'] after:text-[#8B5CF6] ${sizes.wordmark} ${
            isDark ? "text-white" : "text-[var(--color-text-primary)]"
          }`}
        >
          Eventora
        </span>

        {showTagline && (
          <span
            className={`mt-1 font-medium tracking-wide ${sizes.tagline} ${
              isDark
                ? "text-[var(--color-text-muted-on-dark)]"
                : "text-[var(--color-text-secondary)]"
            }`}
          >
            Discover. Book. Experience.
          </span>
        )}
      </span>
    </span>
  );
}
