import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithIntl } from "../fixtures/intl";
import { nextNavigationMock } from "../fixtures/navigation";
import AdminLayout from "@/app/[locale]/admin/layout";

vi.mock("next/navigation", () => nextNavigationMock);

vi.mock("next-intl/server", async () => (await import("../fixtures/nextIntlServer")).nextIntlServerMock);

vi.mock("@/i18n/requireLocale", () => ({
  requireLocale: async () => "de",
}));

vi.mock("@/lib/adminSession", () => ({
  isAdminAuthenticated: async () => false,
}));

/**
 * The admin footer credit is the same DeveloperCredit the public footer
 * renders (docs/eastereggs.md), so it must behave identically: a real link
 * to mkoncz.me, new tab, announced as external. Rendered directly rather
 * than through adminPages.test.tsx's Page-level pattern — this is the one
 * thing the Layout itself owns that a Page render never exercises.
 */
describe("AdminLayout footer credit", () => {
  it("links the credit line to mkoncz.me, opening in a new tab", async () => {
    const ui = await AdminLayout({
      children: <div />,
      params: Promise.resolve({ locale: "de" }),
    });
    renderWithIntl(ui);

    const link = screen.getByRole("link", { name: "Milan Koncz, externer Link, öffnet in neuem Tab" });
    expect(link).toHaveAttribute("href", "https://mkoncz.me");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveClass("link-underline");
    expect(link.closest("footer")).toHaveTextContent("Gestaltet und entwickelt von");
  });
});
