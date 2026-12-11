import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App", () => {
  it("renders the application name", () => {
    render(<App />);

    expect(
      screen.getByText("Event Ticket Booking")
    ).toBeInTheDocument();
  });

  it("renders the main welcome heading", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Your next experience awaits.",
      })
    ).toBeInTheDocument();
  });

  it("renders the frontend initialization message", () => {
    render(<App />);

    expect(
      screen.getByText("Frontend initialized successfully")
    ).toBeInTheDocument();
  });
});
