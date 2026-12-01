import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { renderWithIntl } from "../../fixtures/intl";
import { DeveloperCredit, DeveloperCreditLink } from "@/components/ui/DeveloperCredit";
import { developerCredit } from "@/content/credit";

describe("DeveloperCredit", () => {
  it.each([
    ["de", "Gestaltet und entwickelt von", "externer Link, öffnet in neuem Tab"],
    ["en", "Designed and built by", "external link, opens in a new tab"],
  ] as const)("renders the %s sentence with the name as its own link", (locale, lead, hint) => {
    const { container } = renderWithIntl(<DeveloperCredit surface="ink" />, { locale });

    expect(container).toHaveTextContent(`${lead} Milan Koncz, ${hint}`);
    const link = screen.getByRole("link", { name: `Milan Koncz, ${hint}` });
    // Only the name is linked, never the lead-in words.
    expect(link.textContent).not.toContain(lead);
  });

  it("links to the URL from content/, opening in a new tab without opener or referrer", () => {
    renderWithIntl(<DeveloperCredit surface="paper" />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", developerCredit.url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("tells a screen reader the link is external and opens a new tab, with no visible icon", () => {
    const { container } = renderWithIntl(<DeveloperCredit surface="ink" />);
    expect(screen.getByRole("link")).toHaveAccessibleName(/externer Link, öffnet in neuem Tab/);
    expect(container.querySelector("svg")).toBeNull();
  });

  it("is reachable by keyboard", async () => {
    renderWithIntl(<DeveloperCredit surface="ink" />);
    await userEvent.tab();
    expect(screen.getByRole("link")).toHaveFocus();
  });

  it("keeps the sentence on one line", () => {
    renderWithIntl(<DeveloperCredit surface="ink" />);
    expect(screen.getByRole("link").closest("p")).toHaveClass("whitespace-nowrap");
  });

  it.each(["ink", "paper"] as const)("has no accessibility violations on the %s surface", async (surface) => {
    const { container } = renderWithIntl(<DeveloperCredit surface={surface} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe("DeveloperCreditLink", () => {
  it("renders the given name as a hardened external link", () => {
    renderWithIntl(<DeveloperCreditLink>Milan Koncz</DeveloperCreditLink>, { locale: "en" });
    const link = screen.getByRole("link", { name: "Milan Koncz, external link, opens in a new tab" });
    expect(link).toHaveAttribute("href", developerCredit.url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
  });
});
