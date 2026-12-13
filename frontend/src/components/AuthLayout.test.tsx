import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AuthLayout } from "./AuthLayout";
import { EVENTORA_MEDIA } from "../events/eventVisuals";

describe("AuthLayout", () => {
  it("renders Eventora branding, showcase messaging, form heading, children, and optional footer", () => {
    render(
      <AuthLayout
        title="Welcome back."
        subtitle="Your next experience awaits."
        footer={<a href="/register">Create an account</a>}
      >
        <form aria-label="Test form">
          <input aria-label="Email" />
        </form>
      </AuthLayout>
    );

    expect(screen.getByText("Eventora")).toBeInTheDocument();
    expect(screen.getByText(/great moments start here\./i)).toBeInTheDocument();
    expect(
      screen.getByText(
        /discover extraordinary experiences\. make unforgettable memories\./i
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(/discover\s*•\s*book\s*•\s*experience/i)
    ).toBeInTheDocument();

    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Welcome back.");

    expect(screen.getByText("Your next experience awaits.")).toBeInTheDocument();
    expect(screen.getByRole("form", { name: /test form/i })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /create an account/i })
    ).toHaveAttribute("href", "/register");
  });

  it("renders the local Eventora authentication artwork with decorative image semantics", () => {
    const { container } = render(
      <AuthLayout title="Sign in" subtitle="Continue">
        <div>Form content</div>
      </AuthLayout>
    );

    const images = container.querySelectorAll("img");
    expect(images).toHaveLength(1);

    const showcaseImage = images[0]!;
    expect(showcaseImage).toHaveAttribute("src", EVENTORA_MEDIA.authExperience);
    expect(showcaseImage).toHaveAttribute("alt", "");
    expect(showcaseImage).toHaveAttribute("aria-hidden", "true");
    expect(showcaseImage).not.toHaveAttribute("loading", "lazy");
  });
});
