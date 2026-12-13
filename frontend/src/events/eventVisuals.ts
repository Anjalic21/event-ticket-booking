import type { LucideIcon } from "lucide-react";
import {
  Cpu,
  Drama,
  GraduationCap,
  Mic,
  Music,
  Palette,
  Sparkles,
  Trophy,
} from "lucide-react";

import heroFestivalPoster from "../assets/posters/hero-festival.webp";
import heroDiscoveryPoster from "../assets/posters/hero-discovery.webp";
import authExperiencePoster from "../assets/posters/auth-experience.webp";
import musicPoster from "../assets/posters/music.webp";
import technologyPoster from "../assets/posters/technology.webp";
import sportsPoster from "../assets/posters/sports.webp";
import artPoster from "../assets/posters/art.webp";
import comedyPoster from "../assets/posters/comedy.webp";
import theatrePoster from "../assets/posters/theatre.webp";
import educationPoster from "../assets/posters/education.webp";
import defaultPoster from "../assets/posters/default.webp";

export const EVENTORA_MEDIA = {
  heroFestival: heroFestivalPoster,
  heroDiscovery: heroDiscoveryPoster,
  authExperience: authExperiencePoster,
  defaultPoster,
} as const;

export type EventVisualCategoryKey =
  | "music"
  | "technology"
  | "sports"
  | "art"
  | "comedy"
  | "theatre"
  | "education"
  | "default";

export interface EventVisualConfig {
  key: EventVisualCategoryKey;
  label: string;
  posterSrc: string;
  posterAlt: string;
  icon: LucideIcon;
  accentColor: string;
  badgeClassName: string;
  overlayGradientClassName: string;
  tintClassName: string;
  borderAccentClassName: string;
}

export const EVENT_VISUAL_CATEGORIES: readonly EventVisualCategoryKey[] = [
  "music",
  "technology",
  "sports",
  "art",
  "comedy",
  "theatre",
  "education",
  "default",
];

const MUSIC_VISUAL: EventVisualConfig = {
  key: "music",
  label: "Music",
  posterSrc: musicPoster,
  posterAlt:
    "Live music concert stage illuminated with electric purple, neon pink, and blue spotlights",
  icon: Music,
  accentColor: "#8B5CF6",
  badgeClassName: "border-purple-200 bg-purple-50 text-purple-800",
  overlayGradientClassName:
    "from-[#100D1C]/85 via-purple-950/35 to-transparent",
  tintClassName: "bg-purple-500/10",
  borderAccentClassName: "hover:border-purple-300",
};

const TECHNOLOGY_VISUAL: EventVisualConfig = {
  key: "technology",
  label: "Technology",
  posterSrc: technologyPoster,
  posterAlt:
    "Modern technology conference keynote stage with deep navy and cyan architectural lighting",
  icon: Cpu,
  accentColor: "#06B6D4",
  badgeClassName: "border-cyan-200 bg-cyan-50 text-cyan-900",
  overlayGradientClassName:
    "from-slate-950/85 via-cyan-950/35 to-transparent",
  tintClassName: "bg-cyan-500/10",
  borderAccentClassName: "hover:border-cyan-300",
};

const SPORTS_VISUAL: EventVisualConfig = {
  key: "sports",
  label: "Sports",
  posterSrc: sportsPoster,
  posterAlt:
    "Floodlit emerald green championship stadium pitch at night",
  icon: Trophy,
  accentColor: "#059669",
  badgeClassName: "border-emerald-200 bg-emerald-50 text-emerald-800",
  overlayGradientClassName:
    "from-slate-950/85 via-emerald-950/30 to-transparent",
  tintClassName: "bg-emerald-500/10",
  borderAccentClassName: "hover:border-emerald-300",
};

const ART_VISUAL: EventVisualConfig = {
  key: "art",
  label: "Art",
  posterSrc: artPoster,
  posterAlt:
    "Contemporary art gallery exhibition with expressive colorful paintings and suspended glass lights",
  icon: Palette,
  accentColor: "#EC4899",
  badgeClassName: "border-pink-200 bg-pink-50 text-pink-800",
  overlayGradientClassName:
    "from-[#171525]/80 via-pink-950/25 to-transparent",
  tintClassName: "bg-pink-500/10",
  borderAccentClassName: "hover:border-pink-300",
};

const COMEDY_VISUAL: EventVisualConfig = {
  key: "comedy",
  label: "Comedy",
  posterSrc: comedyPoster,
  posterAlt:
    "Intimate comedy club stage microphone under a warm golden spotlight against red velvet curtains",
  icon: Mic,
  accentColor: "#D97706",
  badgeClassName: "border-amber-200 bg-amber-50 text-amber-900",
  overlayGradientClassName:
    "from-stone-950/85 via-amber-950/30 to-transparent",
  tintClassName: "bg-amber-500/10",
  borderAccentClassName: "hover:border-amber-300",
};

const THEATRE_VISUAL: EventVisualConfig = {
  key: "theatre",
  label: "Theatre",
  posterSrc: theatrePoster,
  posterAlt:
    "Grand performing arts theatre stage framed by burgundy velvet curtains and golden spotlights",
  icon: Drama,
  accentColor: "#9F1239",
  badgeClassName: "border-rose-200 bg-rose-50 text-rose-900",
  overlayGradientClassName:
    "from-[#171525]/85 via-rose-950/35 to-transparent",
  tintClassName: "bg-rose-500/10",
  borderAccentClassName: "hover:border-rose-300",
};

const EDUCATION_VISUAL: EventVisualConfig = {
  key: "education",
  label: "Education",
  posterSrc: educationPoster,
  posterAlt:
    "Modern architectural lecture hall and collaborative workshop space with indigo and teal accents",
  icon: GraduationCap,
  accentColor: "#4F46E5",
  badgeClassName: "border-indigo-200 bg-indigo-50 text-indigo-800",
  overlayGradientClassName:
    "from-slate-950/80 via-indigo-950/25 to-transparent",
  tintClassName: "bg-indigo-500/10",
  borderAccentClassName: "hover:border-indigo-300",
};

export const DEFAULT_EVENT_VISUAL: EventVisualConfig = {
  key: "default",
  label: "Event",
  posterSrc: defaultPoster,
  posterAlt:
    "Atmospheric contemporary cultural venue with glowing suspended light rings",
  icon: Sparkles,
  accentColor: "#6D28D9",
  badgeClassName: "border-violet-200 bg-violet-50 text-violet-800",
  overlayGradientClassName:
    "from-[#100D1C]/85 via-violet-950/30 to-transparent",
  tintClassName: "bg-violet-500/10",
  borderAccentClassName: "hover:border-violet-300",
};

const CATEGORY_ALIAS_MAP: Readonly<Record<string, EventVisualConfig>> = {
  music: MUSIC_VISUAL,
  concert: MUSIC_VISUAL,
  concerts: MUSIC_VISUAL,
  festival: MUSIC_VISUAL,
  festivals: MUSIC_VISUAL,
  "live music": MUSIC_VISUAL,

  technology: TECHNOLOGY_VISUAL,
  tech: TECHNOLOGY_VISUAL,
  conference: TECHNOLOGY_VISUAL,
  conferences: TECHNOLOGY_VISUAL,
  hackathon: TECHNOLOGY_VISUAL,

  sports: SPORTS_VISUAL,
  sport: SPORTS_VISUAL,
  athletics: SPORTS_VISUAL,
  football: SPORTS_VISUAL,

  art: ART_VISUAL,
  arts: ART_VISUAL,
  exhibition: ART_VISUAL,
  exhibitions: ART_VISUAL,
  gallery: ART_VISUAL,

  comedy: COMEDY_VISUAL,
  "stand-up": COMEDY_VISUAL,
  standup: COMEDY_VISUAL,
  "stand up": COMEDY_VISUAL,

  theatre: THEATRE_VISUAL,
  theater: THEATRE_VISUAL,
  "performing arts": THEATRE_VISUAL,
  drama: THEATRE_VISUAL,

  education: EDUCATION_VISUAL,
  workshop: EDUCATION_VISUAL,
  workshops: EDUCATION_VISUAL,
  seminar: EDUCATION_VISUAL,
  seminars: EDUCATION_VISUAL,
  learning: EDUCATION_VISUAL,
};

export function resolveEventVisuals(
  category?: string | null
): EventVisualConfig {
  const normalized = category?.trim().toLowerCase() ?? "";

  if (!normalized) {
    return DEFAULT_EVENT_VISUAL;
  }

  return CATEGORY_ALIAS_MAP[normalized] ?? DEFAULT_EVENT_VISUAL;
}
