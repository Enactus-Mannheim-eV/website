import { afterEach, describe, expect, it, vi } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";

async function importFresh() {
  vi.resetModules();
  return import("@/lib/seo");
}

afterEach(() => {
  delete process.env.NEXT_PUBLIC_SITE_URL;
});

describe("pageAlternates", () => {
  it("builds a canonical URL for the requested locale", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com";
    const { pageAlternates } = await importFresh();
    expect(pageAlternates("/prozess", "de")!.canonical).toBe("https://example.com/prozess");
    expect(pageAlternates("/prozess", "en")!.canonical).toBe("https://example.com/en/prozess");
  });

  it("declares reciprocal de/en hreflang alternates plus an x-default pointing at German", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com";
    const { pageAlternates } = await importFresh();
    const alternates = pageAlternates("/prozess", "de")!;
    expect(alternates.languages).toEqual({
      de: "https://example.com/prozess",
      en: "https://example.com/en/prozess",
      "x-default": "https://example.com/prozess",
    });
  });

  it("returns the same hreflang languages map regardless of which locale is canonical", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com";
    const { pageAlternates } = await importFresh();
    expect(pageAlternates("/prozess", "de")!.languages).toEqual(pageAlternates("/prozess", "en")!.languages);
  });

  it("honors the one route whose English slug differs from German (/termine -> /en/calendar)", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com";
    const { pageAlternates } = await importFresh();
    const alternates = pageAlternates("/termine", "en")!;
    expect(alternates.canonical).toBe("https://example.com/en/calendar");
    expect(alternates.languages?.de).toBe("https://example.com/termine");
  });
});

describe("ogCardPath", () => {
  it("maps each kind of page to its card, the homepage to the shared logo card", async () => {
    const { ogCardPath } = await importFresh();
    expect(ogCardPath("/", "de")).toBe("/og/home.png");
    expect(ogCardPath("/", "en")).toBe("/og/home.png");
    expect(ogCardPath("/prozess", "de")).toBe("/og/prozess.de.png");
    expect(ogCardPath("/termine", "en")).toBe("/og/termine.en.png");
    expect(ogCardPath("/projekte/archiv", "en")).toBe("/og/projekte-archiv.en.png");
    expect(ogCardPath("/projekte/mealyo", "de")).toBe("/og/projekt-mealyo.de.png");
  });

  // The drift guard: the card for a new route or project has to exist before
  // the page can reference it, or the share preview would silently be empty.
  it("has a real card file for every page in the sitemap, in both languages", async () => {
    const { ogCardPath } = await importFresh();
    const { routes } = await import("@/content/navigation");
    const { projects } = await import("@/content/projects");
    const paths = [
      ...Object.values(routes),
      "/projekte/archiv",
      ...projects.map((project) => `/projekte/${project.slug}`),
    ];
    for (const path of paths) {
      for (const locale of ["de", "en"] as const) {
        const card = ogCardPath(path, locale);
        expect(existsSync(join(process.cwd(), "public", card)), `${path} (${locale}) -> ${card}`).toBe(true);
      }
    }
  });
});

describe("buildPageMetadata", () => {
  const input = { path: "/prozess", locale: "de", title: "Titel, Enactus Mannheim", description: "Beschreibung." } as const;

  it("uses the title exactly, bypassing the layout's template", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com";
    const { buildPageMetadata } = await importFresh();
    expect(buildPageMetadata(input).title).toEqual({ absolute: "Titel, Enactus Mannheim" });
  });

  it("keeps Open Graph and Twitter in step with the canonical URL, title and description", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com";
    const { buildPageMetadata } = await importFresh();
    const metadata = buildPageMetadata(input);
    expect(metadata.openGraph).toMatchObject({
      type: "website",
      url: "https://example.com/prozess",
      siteName: "Enactus Mannheim",
      locale: "de_DE",
      alternateLocale: ["en_US"],
      title: input.title,
      description: input.description,
      images: [{ url: "/og/prozess.de.png", width: 1200, height: 630, alt: input.title }],
    });
    expect(metadata.twitter).toMatchObject({ card: "summary_large_image", images: ["/og/prozess.de.png"] });
    expect((metadata.alternates as { canonical: string }).canonical).toBe("https://example.com/prozess");
  });

  it("declares the English locale and canonical on the English page", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com";
    const { buildPageMetadata } = await importFresh();
    const metadata = buildPageMetadata({ ...input, locale: "en" });
    expect(metadata.openGraph).toMatchObject({ url: "https://example.com/en/prozess", locale: "en_US", alternateLocale: ["de_DE"] });
  });

  // Next only adds the app-level opengraph-image to pages that set no images
  // of their own, so the homepage has to name its card explicitly.
  it("names the shared logo card on the homepage", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.com";
    const { buildPageMetadata } = await importFresh();
    const metadata = buildPageMetadata({ ...input, path: "/" });
    expect(metadata.openGraph).toMatchObject({ images: [{ url: "/og/home.png" }] });
    expect(metadata.twitter).toMatchObject({ images: ["/og/home.png"] });
  });
});
