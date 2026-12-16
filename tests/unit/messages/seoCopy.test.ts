import { describe, expect, it } from "vitest";
import de from "@/messages/de.json";
import en from "@/messages/en.json";

const CATALOGS = { de, en } as const;

describe("Seo copy", () => {
  for (const [locale, catalog] of Object.entries(CATALOGS)) {
    const { titles } = catalog.Seo;

    // Search results cut a title at roughly 60 characters.
    it(`keeps every ${locale} page title within 60 characters, naming the site exactly once`, () => {
      for (const [key, title] of Object.entries(titles)) {
        const shown = title.replace("{name}", "Greenscape");
        expect(shown.length, `${key}: ${shown}`).toBeLessThanOrEqual(60);
        expect(shown.match(/Enactus Mannheim/g)?.length, key).toBe(1);
      }
    });

    it(`has a title for every ${locale} page that has a description`, () => {
      const described = Object.keys(catalog.Seo).filter((key) => !["titles", "projectArchived"].includes(key));
      for (const key of described) expect(titles, key).toHaveProperty(key);
    });

    it(`gives every ${locale} project status a description that names the project`, () => {
      for (const status of ["active", "cancelled", "paused", "spinoff"] as const) {
        expect(catalog.Seo.projectArchived[status]).toContain("{name}");
      }
    });
  }
});
