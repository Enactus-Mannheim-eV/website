import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import de from "@/messages/de.json";
import en from "@/messages/en.json";

vi.mock("next-intl/server", () => ({
  getTranslations: async ({ locale }: { locale: "de" | "en" }) => {
    const routes = (locale === "de" ? de : en).Routes as Record<string, string>;
    return (key: string) => routes[key];
  },
}));

import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";

async function renderedJson(locale: "de" | "en", trail: Parameters<typeof BreadcrumbJsonLd>[0]["trail"]) {
  const { container } = render(await BreadcrumbJsonLd({ locale, trail }));
  const script = container.querySelector('script[type="application/ld+json"]');
  return JSON.parse(script?.innerHTML ?? "{}");
}

describe("BreadcrumbJsonLd", () => {
  it("labels a nav route with the words the header shows, in the page's language", async () => {
    const german = await renderedJson("de", [{ routeKey: "prozess" }]);
    expect(german.itemListElement.map((item: { name: string }) => item.name)).toEqual(["Startseite", "Prozess"]);
    const english = await renderedJson("en", [{ routeKey: "prozess" }]);
    expect(english.itemListElement.map((item: { name: string }) => item.name)).toEqual([
      en.Routes.home,
      en.Routes.prozess,
    ]);
  });

  it("accepts a page that is not a nav item, such as a single project", async () => {
    const json = await renderedJson("de", [
      { routeKey: "projekte" },
      { path: "/projekte/mealyo", name: "Mealyo" },
    ]);
    expect(json.itemListElement).toHaveLength(3);
    expect(json.itemListElement[1].item).toMatch(/\/projekte$/);
    expect(json.itemListElement[2]).toMatchObject({ position: 3, name: "Mealyo" });
    expect(json.itemListElement[2]).not.toHaveProperty("item");
  });
});
