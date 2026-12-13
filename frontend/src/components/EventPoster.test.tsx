import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EventPoster } from "./EventPoster";
import { EVENTORA_MEDIA } from "../events/eventVisuals";

describe("EventPoster", () => {
  it("renders a lazy-loaded object-cover poster resolved for the event category", () => {
    render(<EventPoster category="Music" alt="Summer Music Festival" />);

    const img = screen.getByRole("img", { name: "Summer Music Festival" });
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img.getAttribute("src")).toBeTruthy();
    expect(img.className).toContain("object-cover");
  });

  it("supports eager loading and decorative image semantics", () => {
    const { container } = render(
      <EventPoster category="Technology" loading="eager" decorative />
    );

    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("falls back cleanly on image load error without triggering an infinite error loop", () => {
    render(<EventPoster category="Sports" alt="Championship Finals" />);

    const img = screen.getByRole("img", { name: "Championship Finals" });
    const initialSrc = img.getAttribute("src");

    fireEvent.error(img);

    const fallbackImg = screen.queryByRole("img", {
      name: "Championship Finals",
    });

    if (fallbackImg) {
      expect(fallbackImg.getAttribute("src")).not.toBe(initialSrc);
      fireEvent.error(fallbackImg);
      expect(
        screen.queryByRole("img", { name: "Championship Finals" })
      ).not.toBeInTheDocument();
    } else {
      expect(fallbackImg).not.toBeInTheDocument();
    }
  });

  it("renders overlay children inside the poster container", () => {
    render(
      <EventPoster category="Art" showOverlay>
        <span>Art</span>
      </EventPoster>
    );

    expect(screen.getByText("Art")).toBeInTheDocument();
  });

  it("handles default poster loading errors for unknown categories without retrying the failed asset", () => {
    const { container } = render(
      <EventPoster
        category="Unlisted Custom Category"
        alt="Custom Experience"
      />
    );

    const img = screen.getByRole("img", { name: "Custom Experience" });
    expect(img).toHaveAttribute("src", EVENTORA_MEDIA.defaultPoster);

    fireEvent.error(img);

    expect(
      screen.queryByRole("img", { name: "Custom Experience" })
    ).not.toBeInTheDocument();
    expect(container.querySelector("img")).not.toBeInTheDocument();
    const fallback = container.querySelector('div[aria-hidden="true"]');
    expect(fallback).toBeInTheDocument();
    expect(fallback?.className).toContain("bg-gradient-to-br");
  });
});
