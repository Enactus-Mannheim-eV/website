import { describe, expect, it } from "vitest";
import { breadcrumbJsonLd, organizationId, websiteId, websiteJsonLd } from "@/lib/structuredData";
import { org } from "@/content/org";
import { routes } from "@/content/navigation";
import de from "@/messages/de.json";
import en from "@/messages/en.json";

const BASE = "https://example.com";

describe("websiteJsonLd", () => {
  it("names the site and the language of the locale it is rendered in", () => {
    expect(websiteJsonLd(BASE, "de")).toMatchObject({
      "@type": "WebSite",
      name: org.shortName,
      alternateName: org.legalName,
      inLanguage: "de",
      url: "https://example.com/",
    });
    expect(websiteJsonLd(BASE, "en")).toMatchObject({ inLanguage: "en", url: "https://example.com/en" });
  });

  it("points its publisher at the organization node the homepage declares", () => {
    expect(websiteJsonLd(BASE, "de").publisher).toEqual({ "@id": organizationId(BASE) });
    expect(organizationId(BASE)).not.toBe(websiteId(BASE));
  });

  it("promises no site search, because the site has none", () => {
    expect(websiteJsonLd(BASE, "de")).not.toHaveProperty("potentialAction");
  });
});

describe("breadcrumbJsonLd", () => {
  const trail = [
    { path: "/projekte", name: "Projekte" },
    { path: "/projekte/mealyo", name: "Mealyo" },
  ];

  // Google's documented rules: at least two items, a position and a name on
  // each, a URL on each but the last.
  it("meets Google's BreadcrumbList requirements", () => {
    const list = breadcrumbJsonLd(BASE, "de", "Startseite", trail);
    const items = list.itemListElement;
    expect(list["@type"]).toBe("BreadcrumbList");
    expect(items.length).toBeGreaterThanOrEqual(2);
    items.forEach((item, index) => {
      expect(item["@type"]).toBe("ListItem");
      expect(item.position).toBe(index + 1);
      expect(item.name.length).toBeGreaterThan(0);
      if (index < items.length - 1) expect(item).toHaveProperty("item");
    });
    expect(items[items.length - 1]).not.toHaveProperty("item");
  });

  it("starts at the homepage and uses absolute, locale-correct URLs", () => {
    const de = breadcrumbJsonLd(BASE, "de", "Startseite", trail).itemListElement;
    expect(de[0]).toMatchObject({ name: "Startseite", item: "https://example.com/" });
    expect(de[1]).toMatchObject({ item: "https://example.com/projekte" });
    const en = breadcrumbJsonLd(BASE, "en", "Home", trail).itemListElement;
    expect(en[0]).toMatchObject({ item: "https://example.com/en" });
    expect(en[1]).toMatchObject({ item: "https://example.com/en/projekte" });
  });

  it("has a non-empty name in both languages for every route the nav can put in a trail", () => {
    for (const key of Object.keys(routes)) {
      expect((de.Routes as Record<string, string>)[key]).toBeTruthy();
      expect((en.Routes as Record<string, string>)[key]).toBeTruthy();
    }
  });
});
