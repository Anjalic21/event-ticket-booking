import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BrandLogo } from "./BrandLogo";

describe("BrandLogo", () => {
  it("renders the Eventora brand name without duplicating text", () => {
    render(<BrandLogo />);

    expect(screen.getByText("Eventora")).toBeInTheDocument();
  });

  it("hides the tagline by default and renders it when showTagline is enabled", () => {
    const { rerender } = render(<BrandLogo />);

    expect(
      screen.queryByText("Discover. Book. Experience.")
    ).not.toBeInTheDocument();

    rerender(<BrandLogo showTagline />);

    expect(
      screen.getByText("Discover. Book. Experience.")
    ).toBeInTheDocument();
  });

  it("marks the decorative emblem as aria-hidden for screen readers", () => {
    const { container } = render(<BrandLogo />);

    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("supports dark and light surface tones", () => {
    const { rerender } = render(<BrandLogo tone="light" />);
    const lightText = screen.getByText("Eventora");
    expect(lightText.className).toContain("text-[var(--color-text-primary)]");

    rerender(<BrandLogo tone="dark" />);
    const darkText = screen.getByText("Eventora");
    expect(darkText.className).toContain("text-white");
  });
});
