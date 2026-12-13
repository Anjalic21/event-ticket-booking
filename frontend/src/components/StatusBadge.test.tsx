import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StatusBadge } from "./StatusBadge";

describe("StatusBadge", () => {
  it.each([
    ["available", "Available"],
    ["sold-out", "Sold Out"],
    ["started", "Started"],
    ["confirmed", "Confirmed"],
    ["cancelled", "Cancelled"],
  ] as const)("renders visible status label for %s without role='status'", (status, expectedText) => {
    render(<StatusBadge status={status} />);

    expect(screen.getByText(expectedText)).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("supports a custom visible label override", () => {
    render(<StatusBadge status="sold-out" label="Sold out" />);

    expect(screen.getByText("Sold out")).toBeInTheDocument();
  });
});
