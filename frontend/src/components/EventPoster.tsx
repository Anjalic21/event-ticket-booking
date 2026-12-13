import { useState, type ReactNode } from "react";
import {
  EVENTORA_MEDIA,
  resolveEventVisuals,
} from "../events/eventVisuals";

export interface EventPosterProps {
  category?: string | null;
  alt?: string;
  decorative?: boolean;
  aspectRatio?: "card" | "thumbnail" | "wide" | "square";
  loading?: "lazy" | "eager";
  showOverlay?: boolean;
  zoomOnHover?: boolean;
  className?: string;
  children?: ReactNode;
}

const ASPECT_CLASSES = {
  card: "aspect-[3/2]",
  thumbnail: "aspect-[4/3]",
  wide: "aspect-[16/9]",
  square: "aspect-square",
} as const;

export function EventPoster({
  category,
  alt,
  decorative = false,
  aspectRatio = "card",
  loading = "lazy",
  showOverlay = true,
  zoomOnHover = false,
  className = "",
  children,
}: EventPosterProps) {
  const visuals = resolveEventVisuals(category);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const activeSrc =
    failedSrc === visuals.posterSrc
      ? EVENTORA_MEDIA.defaultPoster
      : visuals.posterSrc;

  const isCompletelyUnavailable =
    failedSrc === EVENTORA_MEDIA.defaultPoster;

  function handleImageError() {
    if (failedSrc === EVENTORA_MEDIA.defaultPoster) {
      return;
    }

    if (visuals.posterSrc === EVENTORA_MEDIA.defaultPoster) {
      setFailedSrc(EVENTORA_MEDIA.defaultPoster);
      return;
    }

    if (failedSrc === visuals.posterSrc) {
      setFailedSrc(EVENTORA_MEDIA.defaultPoster);
      return;
    }

    setFailedSrc(visuals.posterSrc);
  }

  return (
    <div
      className={`relative overflow-hidden bg-[var(--color-surface-dark-elevated)] ${ASPECT_CLASSES[aspectRatio]} ${className}`.trim()}
    >
      {isCompletelyUnavailable ? (
        <div
          aria-hidden="true"
          className={`h-full w-full bg-gradient-to-br ${visuals.overlayGradientClassName}`}
        />
      ) : (
        <img
          src={activeSrc}
          alt={decorative ? "" : (alt ?? visuals.posterAlt)}
          aria-hidden={decorative ? "true" : undefined}
          loading={loading}
          onError={handleImageError}
          className={`h-full w-full object-cover ${
            zoomOnHover
              ? "transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
              : ""
          }`.trim()}
        />
      )}

      {showOverlay && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${visuals.overlayGradientClassName}`}
        />
      )}

      {children}
    </div>
  );
}
