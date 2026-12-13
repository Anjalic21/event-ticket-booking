import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EventSkeletonGrid } from "./EventSkeletonGrid";

describe("EventSkeletonGrid", () => {
  it("announces loading once with role='status' and renders aria-hidden skeleton cards", () => {
    const { container } = render(<EventSkeletonGrid count={6} />);

    const statuses = screen.getAllByRole("status");
    expect(statuses).toHaveLength(1);
    expect(statuses[0]).toHaveTextContent(/loading events/i);

    const skeletonCards = container.querySelectorAll('[aria-hidden="true"]');
    expect(skeletonCards.length).toBeGreaterThanOrEqual(6);
  });
});
