import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { CategoryNavigation } from "./CategoryNavigation";

describe("CategoryNavigation", () => {
  it("renders All Events and all seven supported category tiles with photographic artwork", () => {
    const { container } = render(
      <CategoryNavigation selectedCategory="" onSelectCategory={vi.fn()} />
    );

    expect(
      screen.getByRole("heading", { name: /explore by category/i })
    ).toBeInTheDocument();

    const expectedLabels = [
      "All Events",
      "Music",
      "Technology",
      "Sports",
      "Art",
      "Comedy",
      "Theatre",
      "Education",
    ];

    for (const label of expectedLabels) {
      expect(
        screen.getByRole("button", { name: new RegExp(`^${label}$`, "i") })
      ).toBeInTheDocument();
    }

    const images = container.querySelectorAll("img");
    expect(images).toHaveLength(expectedLabels.length);
    for (const img of images) {
      expect(img).toHaveAttribute("alt", "");
      expect(img).toHaveAttribute("aria-hidden", "true");
    }
  });

  it("marks the active category tile with aria-pressed='true' case-insensitively", () => {
    const { rerender } = render(
      <CategoryNavigation selectedCategory="" onSelectCategory={vi.fn()} />
    );

    expect(
      screen.getByRole("button", { name: /^all events$/i })
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: /^music$/i })
    ).toHaveAttribute("aria-pressed", "false");

    rerender(
      <CategoryNavigation
        selectedCategory="  music "
        onSelectCategory={vi.fn()}
      />
    );

    expect(
      screen.getByRole("button", { name: /^all events$/i })
    ).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByRole("button", { name: /^music$/i })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("marks no category tile as selected when a custom admin category is active", () => {
    render(
      <CategoryNavigation
        selectedCategory="Culinary"
        onSelectCategory={vi.fn()}
      />
    );

    const buttons = screen.getAllByRole("button");
    for (const button of buttons) {
      expect(button).toHaveAttribute("aria-pressed", "false");
    }
  });

  it("invokes onSelectCategory with the category value or empty string for All Events", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    render(
      <CategoryNavigation selectedCategory="" onSelectCategory={onSelect} />
    );

    await user.click(screen.getByRole("button", { name: /^technology$/i }));
    expect(onSelect).toHaveBeenCalledWith("Technology");

    await user.click(screen.getByRole("button", { name: /^all events$/i }));
    expect(onSelect).toHaveBeenCalledWith("");
  });

  it("supports keyboard activation and disabled state", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    const { rerender } = render(
      <CategoryNavigation selectedCategory="" onSelectCategory={onSelect} />
    );

    const musicButton = screen.getByRole("button", { name: /^music$/i });
    musicButton.focus();
    await user.keyboard("{Enter}");
    expect(onSelect).toHaveBeenCalledWith("Music");

    onSelect.mockReset();
    rerender(
      <CategoryNavigation
        selectedCategory=""
        disabled
        onSelectCategory={onSelect}
      />
    );

    await user.click(screen.getByRole("button", { name: /^sports$/i }));
    expect(onSelect).not.toHaveBeenCalled();
  });
});
