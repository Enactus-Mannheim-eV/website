import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { renderWithIntl } from "../../fixtures/intl";
import { PartnerMarquee } from "@/components/sections/PartnerMarquee";
import { partners } from "@/content/partners";

describe("PartnerMarquee", () => {
  it("renders every partner's logo once visibly, labeled with its name", () => {
    renderWithIntl(<PartnerMarquee />);
    for (const partner of partners) {
      expect(screen.getAllByAltText(partner.name).length).toBeGreaterThan(0);
    }
  });

  it("duplicates the track for a seamless loop, hiding the duplicate from assistive technology", () => {
    renderWithIntl(<PartnerMarquee />);
    const firstPartnerOccurrences = screen.getAllByAltText(partners[0].name);
    expect(firstPartnerOccurrences).toHaveLength(2);
    const hiddenCopy = firstPartnerOccurrences.find(
      (el) => el.closest('[aria-hidden="true"]') !== null,
    );
    expect(hiddenCopy).toBeDefined();
  });

  it("hides the duplicate half under reduced motion instead of scrolling through it twice", () => {
    const { container } = renderWithIntl(<PartnerMarquee />);
    // Scoped to the track viewport, not the whole section — the section also
    // carries a decorative, aria-hidden golden-thread SVG (ThreadSegment)
    // that this assertion isn't about.
    const viewport = container.querySelector(".overflow-hidden");
    const hiddenWrappers = viewport!.querySelectorAll('[aria-hidden="true"]');
    expect(hiddenWrappers.length).toBe(partners.length);
    for (const wrapper of hiddenWrappers) {
      expect(wrapper).toHaveClass("motion-reduce:hidden");
    }
  });

  // A sideways scroll region cannot be focused or scrolled by keyboard (axe:
  // scrollable-region-focusable). Under reduced motion the track wraps onto
  // rows instead; the e2e suite checks that nothing actually scrolls.
  it("wraps onto rows under reduced motion instead of becoming a scroller", () => {
    const { container } = renderWithIntl(<PartnerMarquee />);
    const viewport = container.querySelector(".overflow-hidden");
    expect(viewport).not.toHaveClass("motion-reduce:overflow-x-auto");
    expect(viewport).toHaveClass("motion-reduce:overflow-visible");
    expect(viewport!.firstElementChild).toHaveClass("motion-reduce:flex-wrap", "motion-reduce:animate-none");
  });

  it("has no accessibility violations", async () => {
    const { container } = renderWithIntl(<PartnerMarquee />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
