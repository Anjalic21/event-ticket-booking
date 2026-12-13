import { describe, expect, it } from "vitest";

import {
  EVENT_VISUAL_CATEGORIES,
  resolveEventVisuals,
} from "./eventVisuals";

describe("eventVisuals", () => {
  it.each([
    ["Music", "music"],
    ["Technology", "technology"],
    ["Sports", "sports"],
    ["Art", "art"],
    ["Comedy", "comedy"],
    ["Theatre", "theatre"],
    ["Education", "education"],
  ] as const)("maps %s to the %s visual configuration", (category, expectedKey) => {
    const visuals = resolveEventVisuals(category);

    expect(visuals.key).toBe(expectedKey);
    expect(visuals.posterSrc).toBeTruthy();
    expect(visuals.posterAlt).toBeTruthy();
    expect(visuals.accentColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
    expect(visuals.badgeClassName).toBeTruthy();
    expect(visuals.overlayGradientClassName).toBeTruthy();
    expect(visuals.tintClassName).toBeTruthy();
    expect(visuals.borderAccentClassName).toBeTruthy();
    expect(visuals.icon).toBeDefined();
  });

  it("matches categories case-insensitively and trims surrounding whitespace", () => {
    expect(resolveEventVisuals("  music ").key).toBe("music");
    expect(resolveEventVisuals("TECHNOLOGY").key).toBe("technology");
    expect(resolveEventVisuals("  SpOrTs\t").key).toBe("sports");
    expect(resolveEventVisuals("  theaTRE ").key).toBe("theatre");
  });

  it.each([
    ["Concert", "music"],
    ["concerts", "music"],
    ["Festival", "music"],
    ["Tech", "technology"],
    ["Conference", "technology"],
    ["Sport", "sports"],
    ["Exhibition", "art"],
    ["Arts", "art"],
    ["Stand-up", "comedy"],
    ["Theater", "theatre"],
    ["Performing Arts", "theatre"],
    ["Workshop", "education"],
    ["Seminar", "education"],
  ] as const)("maps alias %s to %s", (alias, expectedKey) => {
    expect(resolveEventVisuals(alias).key).toBe(expectedKey);
  });

  it("assigns distinct poster assets across every supported category", () => {
    const posterSources = EVENT_VISUAL_CATEGORIES.map(
      (key) => resolveEventVisuals(key === "default" ? "unknown-category" : key).posterSrc
    );

    expect(EVENT_VISUAL_CATEGORIES).toContain("music");
    expect(EVENT_VISUAL_CATEGORIES).toContain("technology");
    expect(EVENT_VISUAL_CATEGORIES).toContain("sports");
    expect(EVENT_VISUAL_CATEGORIES).toContain("art");
    expect(EVENT_VISUAL_CATEGORIES).toContain("comedy");
    expect(EVENT_VISUAL_CATEGORIES).toContain("theatre");
    expect(EVENT_VISUAL_CATEGORIES).toContain("education");
    expect(EVENT_VISUAL_CATEGORIES).toContain("default");

    expect(new Set(posterSources).size).toBe(EVENT_VISUAL_CATEGORIES.length);
  });

  it("falls back safely for unknown, empty, whitespace, or nullish categories", () => {
    for (const input of ["Culinary", "Networking", "", "   ", null, undefined]) {
      const visuals = resolveEventVisuals(input);

      expect(visuals.key).toBe("default");
      expect(visuals.posterSrc).toBeTruthy();
      expect(visuals.posterAlt).toBeTruthy();
      expect(visuals.accentColor).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(visuals.badgeClassName).toBeTruthy();
      expect(visuals.overlayGradientClassName).toBeTruthy();
    }
  });
});
