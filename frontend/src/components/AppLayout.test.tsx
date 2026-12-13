import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import { AppLayout } from "./AppLayout";
import { useAuth } from "../auth/useAuth";
import type { AuthContextValue } from "../auth/auth.context";

vi.mock("../auth/useAuth", () => ({
  useAuth: vi.fn(),
}));

const mockUseAuth = vi.mocked(useAuth);

const regularUser = {
  id: "user-1",
  name: "Alice Johnson",
  email: "alice@example.com",
  role: "USER" as const,
};

const adminUser = {
  id: "admin-1",
  name: "Bob Admin",
  email: "admin@example.com",
  role: "ADMIN" as const,
};

function setAuth(overrides: Partial<AuthContextValue> = {}) {
  mockUseAuth.mockReturnValue({
    user: regularUser,
    token: "valid-token",
    isAuthenticated: true,
    isLoading: false,
    sessionError: null,
    sessionExpiredMessage: null,
    login: vi.fn().mockResolvedValue(true),
    logout: vi.fn(),
    retrySession: vi.fn(),
    ...overrides,
  });
}

function renderLayout(initialPath = "/") {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<h1>Events Content</h1>} />
          <Route path="/bookings" element={<h1>Bookings Content</h1>} />
          <Route path="/admin" element={<h1>Admin Content</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

describe("AppLayout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setAuth();
  });

  it("renders branding, primary navigation links, user details, logout button, and child outlet", () => {
    renderLayout("/");

    const header = screen.getByRole("banner");
    expect(within(header).getByText("Eventora")).toBeInTheDocument();

    const primaryNav = screen.getByRole("navigation", {
      name: /primary navigation/i,
    });
    expect(
      within(primaryNav).getByRole("link", { name: /^events$/i })
    ).toHaveAttribute("href", "/");
    expect(
      within(primaryNav).getByRole("link", { name: /my bookings/i })
    ).toHaveAttribute("href", "/bookings");

    expect(screen.getByText("Alice Johnson")).toBeInTheDocument();
    expect(screen.getByText("alice@example.com")).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: /log out/i })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Events Content" })
    ).toBeInTheDocument();
  });

  it("hides administrator navigation for regular users and shows it for administrators", () => {
    setAuth({ user: regularUser });
    const { unmount } = renderLayout("/");

    expect(
      screen.queryByRole("link", { name: /admin/i })
    ).not.toBeInTheDocument();

    unmount();

    setAuth({ user: adminUser });
    renderLayout("/");

    const primaryNav = screen.getByRole("navigation", {
      name: /primary navigation/i,
    });
    expect(
      within(primaryNav).getByRole("link", { name: /^admin$/i })
    ).toHaveAttribute("href", "/admin");
  });

  it("marks the active navigation link based on the current route", () => {
    setAuth({ user: adminUser });
    renderLayout("/bookings");

    const primaryNav = screen.getByRole("navigation", {
      name: /primary navigation/i,
    });
    const eventsLink = within(primaryNav).getByRole("link", {
      name: /^events$/i,
    });
    const bookingsLink = within(primaryNav).getByRole("link", {
      name: /my bookings/i,
    });
    const adminLink = within(primaryNav).getByRole("link", {
      name: /^admin$/i,
    });

    expect(bookingsLink).toHaveAttribute("aria-current", "page");
    expect(eventsLink).not.toHaveAttribute("aria-current", "page");
    expect(adminLink).not.toHaveAttribute("aria-current", "page");
  });

  it("calls logout when the logout button is clicked", async () => {
    const user = userEvent.setup();
    const logoutMock = vi.fn();
    setAuth({ logout: logoutMock });

    renderLayout("/");

    await user.click(screen.getByRole("button", { name: /log out/i }));

    expect(logoutMock).toHaveBeenCalledTimes(1);
  });

  it("toggles accessible mobile navigation and closes it after selecting a link", async () => {
    const user = userEvent.setup();
    setAuth({ user: adminUser });

    renderLayout("/");

    const toggleButton = screen.getByRole("button", {
      name: /open navigation menu/i,
    });
    expect(toggleButton).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("navigation", { name: /mobile navigation/i })
    ).not.toBeInTheDocument();

    await user.click(toggleButton);

    const closeButton = screen.getByRole("button", {
      name: /close navigation menu/i,
    });
    expect(closeButton).toHaveAttribute("aria-expanded", "true");

    const mobileNav = screen.getByRole("navigation", {
      name: /mobile navigation/i,
    });
    expect(
      within(mobileNav).getByRole("link", { name: /^events$/i })
    ).toBeInTheDocument();
    expect(
      within(mobileNav).getByRole("link", { name: /my bookings/i })
    ).toBeInTheDocument();
    expect(
      within(mobileNav).getByRole("link", { name: /^admin$/i })
    ).toBeInTheDocument();

    await user.click(
      within(mobileNav).getByRole("link", { name: /my bookings/i })
    );

    expect(
      screen.getByRole("heading", { name: "Bookings Content" })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("navigation", { name: /mobile navigation/i })
    ).not.toBeInTheDocument();
  });

  it("renders the Eventora footer with role-appropriate navigation", () => {
    setAuth({ user: regularUser });
    const { unmount } = renderLayout("/");

    const regularFooter = screen.getByRole("contentinfo");
    expect(within(regularFooter).getByText("Eventora")).toBeInTheDocument();
    expect(
      within(regularFooter).getByRole("link", { name: /explore events/i })
    ).toHaveAttribute("href", "/");
    expect(
      within(regularFooter).queryByRole("link", { name: /manage events/i })
    ).not.toBeInTheDocument();

    unmount();

    setAuth({ user: adminUser });
    renderLayout("/");

    const adminFooter = screen.getByRole("contentinfo");
    expect(
      within(adminFooter).getByRole("link", { name: /manage events/i })
    ).toHaveAttribute("href", "/admin");
  });

  it("renders a skip-to-main-content link targeting the main content landmark", () => {
    renderLayout("/");

    const skipLink = screen.getByRole("link", {
      name: /skip to main content/i,
    });
    expect(skipLink).toHaveAttribute("href", "#main-content");

    const main = screen.getByRole("main");
    expect(main).toHaveAttribute("id", "main-content");
    expect(main).toHaveAttribute("tabindex", "-1");
  });

  it("truncates long user names and emails cleanly in the header user badge", () => {
    const longName =
      "Alexandria Maximiliana Longbottom-Fitzpatrick";
    const longEmail =
      "alexandria.maximiliana.longbottom@extremely-long-enterprise-domain.example.com";

    setAuth({
      user: {
        ...regularUser,
        name: longName,
        email: longEmail,
      },
    });

    renderLayout("/");

    const header = screen.getByRole("banner");
    expect(within(header).getByText(longName).className).toContain("truncate");
    expect(within(header).getByText(longEmail).className).toContain("truncate");
  });

  it("closes the mobile navigation drawer and invokes logout when mobile Log out is clicked", async () => {
    const user = userEvent.setup();
    const logoutMock = vi.fn();
    setAuth({ logout: logoutMock });

    renderLayout("/");

    await user.click(
      screen.getByRole("button", { name: /open navigation menu/i })
    );

    const mobileNav = screen.getByRole("navigation", {
      name: /mobile navigation/i,
    });
    const mobileDrawer = mobileNav.parentElement!;

    await user.click(
      within(mobileDrawer).getByRole("button", { name: /log out/i })
    );

    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole("navigation", { name: /mobile navigation/i })
    ).not.toBeInTheDocument();
  });
});
