import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { HeroBanner } from "./HeroBanner";
import { EVENTORA_MEDIA } from "../events/eventVisuals";

describe("HeroBanner", () => {
  it("renders the Eventora hero tagline, headline, description, and CTAs", () => {
    render(
      <MemoryRouter>
        <HeroBanner />
      </MemoryRouter>
    );

    expect(
      screen.getByText(/discover\s*•\s*book\s*•\s*experience/i)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Life is better live." })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/discover unforgettable events/i)
    ).toBeInTheDocument();

    expect(
      screen.getByRole("link", { name: /explore events/i })
    ).toHaveAttribute("href", "#discover-events");
    expect(
      screen.getByRole("link", { name: /my bookings/i })
    ).toHaveAttribute("href", "/bookings");
  });

  it("uses the local hero-festival asset with eager loading and decorative semantics", () => {
    const { container } = render(
      <MemoryRouter>
        <HeroBanner />
      </MemoryRouter>
    );

    const img = container.querySelector("img");
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute("src", EVENTORA_MEDIA.heroFestival);
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("triggers Explore Events scrolling/focus callback when clicked", async () => {
    const user = userEvent.setup();
    const onExploreClick = vi.fn();

    render(
      <MemoryRouter>
        <HeroBanner onExploreClick={onExploreClick} />
      </MemoryRouter>
    );

    await user.click(screen.getByRole("link", { name: /explore events/i }));

    expect(onExploreClick).toHaveBeenCalledTimes(1);
  });

  it("navigates to My Bookings when the secondary CTA is clicked", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<HeroBanner />} />
          <Route path="/bookings" element={<h1>My Bookings Page</h1>} />
        </Routes>
      </MemoryRouter>
    );

    await user.click(screen.getByRole("link", { name: /my bookings/i }));

    expect(
      screen.getByRole("heading", { name: "My Bookings Page" })
    ).toBeInTheDocument();
  });

  it("renders safely outside a Router context", () => {
    render(<HeroBanner />);

    expect(
      screen.getByRole("heading", { level: 1, name: "Life is better live." })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /my bookings/i })
    ).toHaveAttribute("href", "/bookings");
  });
});
