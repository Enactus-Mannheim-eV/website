import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { renderWithIntl } from "../../fixtures/intl";
import { mockMatchMedia } from "../../fixtures/matchMedia";
import { AlumniEmployers } from "@/components/sections/AlumniEmployers";
import { alumniEmployers } from "@/content/alumniEmployers";

beforeEach(() => {
  mockMatchMedia(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("AlumniEmployers", () => {
  it("renders the section heading", () => {
    renderWithIntl(<AlumniEmployers />);
    expect(
      screen.getByRole("heading", { level: 2, name: "Wo unsere Alumni heute arbeiten" }),
    ).toBeInTheDocument();
  });

  // The wall is aria-hidden, so this sentence is the only place the companies
  // exist as text. It must stay visible: text that only crawlers or screen
  // readers could see would read as cloaking.
  it("names a selection of employers in one visible sentence, joined with a locale-correct list", () => {
    renderWithIntl(<AlumniEmployers />);
    const sentence = screen.getByText(/^Alumni von Enactus Mannheim arbeiten heute unter anderem bei /);
    expect(sentence).toBeVisible();
    expect(sentence.className).not.toMatch(/sr-only|hidden/);
    expect(sentence).toHaveTextContent(
      "McKinsey & Company, BCG, Bain & Company, KPMG, Deloitte, PwC, EY-Parthenon, BASF, Porsche und Deutsche Bundesbank.",
    );
    expect(sentence.closest("[aria-hidden='true']")).toBeNull();
  });

  it("has no accessibility violations", async () => {
    const { container } = renderWithIntl(<AlumniEmployers />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("renders the alumni-employer logos as a decorative, hidden background field", () => {
    const { container } = renderWithIntl(<AlumniEmployers />);
    const field = container.querySelector('[aria-hidden="true"]');
    expect(field).toBeInTheDocument();
    const images = field!.querySelectorAll("img");
    expect(images.length).toBeGreaterThanOrEqual(alumniEmployers.length);
    for (const img of images) {
      expect(img).toHaveAttribute("alt", "");
    }
  });

  // Regression for the dock/proximity effect never firing (2026-08-19): the
  // field used to carry pointer-events-none, which makes an element (and
  // every descendant that doesn't explicitly override it) invisible to hit
  // testing — so ProximityGroup's own pointermove listener, attached to
  // this exact element, never received an event. Asserting the class string
  // directly, not computed style: jsdom doesn't apply the project's actual
  // Tailwind CSS, so getComputedStyle can't tell the two states apart here.
  it("does not carry pointer-events-none on the logo field, so ProximityGroup's listener can receive hover events", () => {
    const { container } = renderWithIntl(<AlumniEmployers />);
    const field = container.querySelector('[aria-hidden="true"]');
    expect(field).toBeInTheDocument();
    expect(field!.className).not.toContain("pointer-events-none");
  });
});
