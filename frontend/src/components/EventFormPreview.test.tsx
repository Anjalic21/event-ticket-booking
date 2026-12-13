import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EventFormPreview } from "./EventFormPreview";
import {
  DEFAULT_EVENT_VISUAL,
  resolveEventVisuals,
} from "../events/eventVisuals";
import type { EventFormValues } from "../events/eventFormValidation";

const emptyValues: EventFormValues = {
  eventCode: "",
  name: "",
  venue: "",
  category: "",
  dateTime: "",
  ticketPrice: "",
  availableSeats: "",
};

const validMusicValues: EventFormValues = {
  eventCode: "MUSIC-2040",
  name: "Midnight Indie Live",
  venue: "Blue Note Arena",
  category: "Music",
  dateTime: "2040-08-18T19:30",
  ticketPrice: "199.5",
  availableSeats: "250",
};

describe("EventFormPreview", () => {
  it("renders current valid draft values with the matching category poster", () => {
    render(<EventFormPreview values={validMusicValues} />);

    const preview = screen.getByRole("complementary", {
      name: /live event preview/i,
    });

    expect(
      within(preview).getByText("Live Event Preview")
    ).toBeInTheDocument();
    expect(within(preview).getByText("MUSIC-2040")).toBeInTheDocument();
    expect(
      within(preview).getByText("Midnight Indie Live")
    ).toBeInTheDocument();
    expect(within(preview).getByText("Music")).toBeInTheDocument();
    expect(within(preview).getByText("Blue Note Arena")).toBeInTheDocument();
    expect(within(preview).getByText("199.50")).toBeInTheDocument();
    expect(within(preview).getByText("250")).toBeInTheDocument();
    expect(within(preview).getByText(/aug 18, 2040/i)).toBeInTheDocument();

    const poster = preview.querySelector("img");
    expect(poster).toBeInTheDocument();
    expect(poster).toHaveAttribute(
      "src",
      resolveEventVisuals("Music").posterSrc
    );
    expect(poster).toHaveAttribute("alt", "");
    expect(poster).toHaveAttribute("aria-hidden", "true");
  });

  it("updates dynamically when draft values change", () => {
    const { rerender } = render(<EventFormPreview values={validMusicValues} />);

    expect(screen.getByText("Midnight Indie Live")).toBeInTheDocument();

    rerender(
      <EventFormPreview
        values={{
          ...validMusicValues,
          name: "AI Builders Summit",
          category: "Technology",
          venue: "Convention Center",
          ticketPrice: "0",
          availableSeats: "0",
        }}
      />
    );

    expect(screen.getByText("AI Builders Summit")).toBeInTheDocument();
    expect(screen.getByText("Technology")).toBeInTheDocument();
    expect(screen.getByText("Convention Center")).toBeInTheDocument();
    expect(screen.getByText("0.00")).toBeInTheDocument();
    expect(screen.getByText("0")).toBeInTheDocument();

    const poster = screen
      .getByRole("complementary", { name: /live event preview/i })
      .querySelector("img");
    expect(poster).toHaveAttribute(
      "src",
      resolveEventVisuals("Technology").posterSrc
    );
  });

  it("falls back to default artwork for unknown categories while displaying custom label", () => {
    render(
      <EventFormPreview
        values={{
          ...validMusicValues,
          category: "Culinary Expo",
        }}
      />
    );

    const preview = screen.getByRole("complementary", {
      name: /live event preview/i,
    });
    expect(within(preview).getByText("Culinary Expo")).toBeInTheDocument();
    expect(preview.querySelector("img")).toHaveAttribute(
      "src",
      DEFAULT_EVENT_VISUAL.posterSrc
    );
  });

  it("shows neutral placeholders for missing or invalid draft values", () => {
    const { rerender } = render(<EventFormPreview values={emptyValues} />);

    const preview = screen.getByRole("complementary", {
      name: /live event preview/i,
    });

    expect(within(preview).getByText("Untitled Event")).toBeInTheDocument();
    expect(within(preview).getByText("Category")).toBeInTheDocument();
    expect(
      within(preview).getByText("Venue to be announced")
    ).toBeInTheDocument();
    expect(
      within(preview).getByText("Date & time pending")
    ).toBeInTheDocument();
    expect(within(preview).getByText("Price not set")).toBeInTheDocument();
    expect(within(preview).getByText("Seats not set")).toBeInTheDocument();

    rerender(
      <EventFormPreview
        values={{
          ...emptyValues,
          dateTime: "2026-02-30T10:00",
          ticketPrice: "-5",
          availableSeats: "1.5",
        }}
      />
    );

    expect(
      within(preview).getByText("Date & time pending")
    ).toBeInTheDocument();
    expect(within(preview).getByText("Price not set")).toBeInTheDocument();
    expect(within(preview).getByText("Seats not set")).toBeInTheDocument();
  });

  it("contains no forms, submit buttons, or fake booking buttons", () => {
    const { container } = render(
      <EventFormPreview values={validMusicValues} />
    );

    expect(container.querySelector("form")).toBeNull();
    expect(container.querySelectorAll("button")).toHaveLength(0);
    expect(
      screen.queryByRole("button", { name: /book tickets/i })
    ).not.toBeInTheDocument();
  });

  it("treats out-of-range numbers as unset while displaying valid zero values", () => {
    const { rerender } = render(
      <EventFormPreview
        values={{
          ...validMusicValues,
          ticketPrice: "10000000000",
          availableSeats: "2147483648",
        }}
      />
    );

    const preview = screen.getByRole("complementary", {
      name: /live event preview/i,
    });
    expect(within(preview).getByText("Price not set")).toBeInTheDocument();
    expect(within(preview).getByText("Seats not set")).toBeInTheDocument();

    rerender(
      <EventFormPreview
        values={{
          ...validMusicValues,
          ticketPrice: "0",
          availableSeats: "0",
        }}
      />
    );

    expect(within(preview).getByText("0.00")).toBeInTheDocument();
    expect(within(preview).getByText("0")).toBeInTheDocument();
    expect(within(preview).getByText("Sold Out")).toBeInTheDocument();
  });
});
