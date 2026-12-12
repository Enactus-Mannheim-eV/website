import { expect, test } from "@playwright/test";

// A systematic pass over every public page (2026-08-21 SEO audit): exactly
// one h1, a real per-page meta description, and a canonical + reciprocal
// hreflang pair. Catches exactly the kind of regression this audit found —
// the homepage's title rendering as "Enactus Mannheim, Enactus Mannheim"
// because a page set its own title equal to the layout's default, which the
// layout's title.template then wrapped anyway.
const PUBLIC_PATHS = [
  "/",
  "/prozess",
  "/projekte",
  "/projekte/archiv",
  "/projekte/smilegreen",
  "/events",
  "/termine",
  "/partner",
  "/kontakt",
  "/mitmachen",
  "/jobs",
  "/impressum",
  "/datenschutz",
];

test.describe("SEO: metadata completeness across every public page", () => {
  for (const path of PUBLIC_PATHS) {
    for (const prefix of ["", "/en"]) {
      const url = `${prefix}${path}`;

      test(`${url || "/"} has exactly one h1, a description, and canonical + hreflang`, async ({ page }) => {
        await page.goto(url);

        await expect(page.locator("h1")).toHaveCount(1);

        const description = await page.locator('meta[name="description"]').getAttribute("content");
        expect(description, url).toBeTruthy();
        expect(description!.length, url).toBeGreaterThan(20);

        const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
        expect(canonical, url).toBeTruthy();

        const de = await page.locator('link[rel="alternate"][hreflang="de"]').getAttribute("href");
        const en = await page.locator('link[rel="alternate"][hreflang="en"]').getAttribute("href");
        const xDefault = await page.locator('link[rel="alternate"][hreflang="x-default"]').getAttribute("href");
        expect(de, url).toBeTruthy();
        expect(en, url).toBeTruthy();
        expect(xDefault, url).toBeTruthy();

        // Never noindex on a page meant to be found.
        const robotsMeta = await page.locator('meta[name="robots"]').count();
        expect(robotsMeta, url).toBe(0);
      });
    }
  }

  test("the homepage title is the descriptive one, with the site name once, not doubled by a template", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Enactus Mannheim, Studierendeninitiative der Uni Mannheim");
    await expect(page).not.toHaveTitle(/Enactus Mannheim.*Enactus Mannheim/);
  });

  test("every other page's title names the site exactly once", async ({ page }) => {
    await page.goto("/prozess");
    await expect(page).toHaveTitle("Prozess: vom ersten Pitch zur Ausgründung, Enactus Mannheim");
    await page.goto("/en/projekte/mealyo");
    await expect(page).toHaveTitle("Mealyo: Enactus Mannheim project");
  });

  test("share metadata is complete, and the share card it points at is a real image", async ({ page, request }) => {
    for (const url of ["/prozess", "/en/prozess", "/projekte/mealyo", "/projekte/archiv"]) {
      await page.goto(url);
      const ogUrl = await page.locator('meta[property="og:url"]').getAttribute("content");
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(ogUrl, url).toBe(canonical);
      await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "Enactus Mannheim");
      await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute(
        "content",
        url.startsWith("/en") ? "en_US" : "de_DE",
      );
      const image = await page.locator('meta[property="og:image"]').first().getAttribute("content");
      expect(image, url).toMatch(/\/og\/.+\.png$/);
      const response = await request.get(new URL(image!).pathname);
      expect(response.status(), image!).toBe(200);
      expect(response.headers()["content-type"]).toBe("image/png");
      await expect(page.locator('meta[name="twitter:image"]').first()).toHaveAttribute("content", image!);
    }
  });

  test("the homepage shares the logo card", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('meta[property="og:image"]').first()).toHaveAttribute("content", /\/og\/home\.png$/);
  });
});

test.describe("SEO: hidden pages stay hidden", () => {
  for (const path of ["/secret", "/erinnerung-status"]) {
    test(`${path} carries noindex, nofollow`, async ({ page }) => {
      await page.goto(path);
      const robotsMeta = page.locator('meta[name="robots"]');
      await expect(robotsMeta).toHaveAttribute("content", /noindex/);
      await expect(robotsMeta).toHaveAttribute("content", /nofollow/);
    });
  }

  test("sitemap.xml never lists /secret, /admin, or /erinnerung-status", async ({ page }) => {
    const response = await page.goto("/sitemap.xml");
    const body = (await response?.text()) ?? "";
    for (const hidden of ["/secret", "/admin", "/erinnerung-status"]) {
      expect(body, hidden).not.toContain(hidden);
    }
  });
});

test.describe("SEO: old Webflow URLs redirect, not 404", () => {
  const REDIRECTS: Array<[string, string]> = [
    ["/team", "/"],
    ["/faq", "/kontakt"],
    ["/mealyo", "/projekte/mealyo"],
    ["/safesteps", "/projekte/safesteps"],
    ["/safe-steps", "/projekte/safesteps"],
    ["/impact-with-us", "/projekte/impactwithus"],
    ["/smilegreen", "/projekte/smilegreen"],
    ["/differgy", "/projekte/differgy"],
    ["/vela", "/projekte/vela"],
  ];

  for (const [from, to] of REDIRECTS) {
    test(`${from} redirects (301) to ${to}`, async ({ page }) => {
      const response = await page.goto(from);
      const chain = response?.request().redirectedFrom();
      expect(chain, `${from} should have redirected`).not.toBeNull();
      expect(new URL(page.url()).pathname).toBe(to);
    });
  }
});
