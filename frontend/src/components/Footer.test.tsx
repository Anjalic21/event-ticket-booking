import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";

import { Footer } from "./Footer";

describe("Footer", () => {
  it("renders Eventora branding, tagline, description, and customer navigation links", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );

    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByText("Eventora")).toBeInTheDocument();
    expect(
      within(footer).getByText("Discover. Book. Experience.")
    ).toBeInTheDocument();
    expect(
      within(footer).getByText(/curated live/i)
    ).toBeInTheDocument();

    const nav = within(footer).getByRole("navigation", {
      name: /footer navigation/i,
    });
    expect(
      within(nav).getByRole("link", { name: /explore events/i })
    ).toHaveAttribute("href", "/");
    expect(
      within(nav).getByRole("link", { name: /my bookings/i })
    ).toHaveAttribute("href", "/bookings");
    expect(
      within(nav).queryByRole("link", { name: /manage events/i })
    ).not.toBeInTheDocument();
  });

  it("shows the administrator link only when isAdmin is true", () => {
    render(
      <MemoryRouter>
        <Footer isAdmin />
      </MemoryRouter>
    );

    const nav = screen.getByRole("navigation", {
      name: /footer navigation/i,
    });
    expect(
      within(nav).getByRole("link", { name: /manage events/i })
    ).toHaveAttribute("href", "/admin");
  });

  it("does not include unsupported social or help links", () => {
    render(
      <MemoryRouter>
        <Footer isAdmin />
      </MemoryRouter>
    );

    const links = screen.getAllByRole("link");
    const hrefs = links.map((link) => link.getAttribute("href"));
    expect(hrefs).toEqual(["/", "/bookings", "/admin"]);
  });
});
