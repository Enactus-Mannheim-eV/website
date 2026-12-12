import { axeBuilder } from "./helpers/axe";
import { expect, test } from "@playwright/test";

test.describe("/projekte", () => {
  test("has no automatically detectable accessibility violations", async ({ page }) => {
    await page.goto("/projekte");
    const results = await (await axeBuilder(page)).analyze();
    expect(results.violations).toEqual([]);
  });

  test("never introduces a horizontal scrollbar at any of the standard breakpoints", async ({
    page,
  }) => {
    await page.goto("/projekte");
    for (const width of [360, 768, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth, `width=${width}`).toBeLessThanOrEqual(clientWidth);
    }
  });

  test("expanding a project card reveals its detail without a page navigation", async ({ page }) => {
    await page.goto("/projekte");
    // The expand/collapse label is the toggle's own sr-only suffix
    // (ProjectsActive.tsx) — needed to disambiguate from the photo
    // lightbox triggers, which are also named "SmileGreen …" now
    // (ImageLightbox's "<alt> vergrößern" label) and also carry
    // aria-expanded, since a Radix Dialog.Trigger sets that too.
    const button = page.getByRole("button", { name: /SmileGreen (Mehr erfahren|Weniger anzeigen)/ });
    await button.scrollIntoViewIfNeeded();

    await expect(button).toHaveAttribute("aria-expanded", "false");
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByText("Tim Köster").first()).toBeVisible();
    await expect(page).toHaveURL(/\/projekte$/);
  });

  test("opening a second card closes the first, and the page never scrolls sideways mid-animation", async ({
    page,
  }) => {
    await page.goto("/projekte");
    const first = page.getByRole("button", { name: /SmileGreen (Mehr erfahren|Weniger anzeigen)/ });
    const second = page.getByRole("button", { name: /Mealyo (Mehr erfahren|Weniger anzeigen)/ });

    await first.click();
    await expect(first).toHaveAttribute("aria-expanded", "true");
    await second.click();
    await expect(second).toHaveAttribute("aria-expanded", "true");
    await expect(first).toHaveAttribute("aria-expanded", "false");

    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  });

  test("loads the YouTube facade only after the play button is clicked", async ({ page }) => {
    await page.goto("/projekte");
    const playButton = page.getByRole("button", { name: "Pitch von Moufense ansehen" });
    await playButton.scrollIntoViewIfNeeded();
    await expect(page.locator("iframe[src*='youtube-nocookie.com']")).toHaveCount(0);

    await playButton.click();
    const iframe = page.locator("iframe[src*='youtube-nocookie.com']");
    await expect(iframe).toHaveAttribute("src", /youtube-nocookie\.com\/embed\/9Ord09u363s/);
  });

  test("links subtly to the project archive", async ({ page }) => {
    await page.goto("/projekte");
    await page.getByRole("link", { name: "Alle bisherigen Projekte im Archiv ansehen" }).click();
    await expect(page).toHaveURL(/\/projekte\/archiv$/);
  });
});

test.describe("/projekte/archiv", () => {
  test("has no automatically detectable accessibility violations", async ({ page }) => {
    await page.goto("/projekte/archiv");
    const results = await (await axeBuilder(page)).analyze();
    expect(results.violations).toEqual([]);
  });

  test("shows Differgy as a spin-off success, not a discontinued project", async ({ page }) => {
    await page.goto("/projekte/archiv");
    const differgy = page.getByRole("link", { name: /Differgy/ });
    await expect(differgy).toContainText("Ausgegründet");
    await expect(differgy).not.toContainText("Eingestellt");
  });

  test("links through to a project's own detail page", async ({ page }) => {
    await page.goto("/projekte/archiv");
    await page.getByRole("link", { name: /Differgy/ }).click();
    await expect(page).toHaveURL(/\/projekte\/differgy$/);
    await expect(page.getByRole("heading", { level: 1, name: "Differgy" })).toBeVisible();
  });
});

test.describe("/projekte/[slug]", () => {
  // A project detail page carries several full-size photos, and the default
  // `waitUntil: "load"` waits for every one of their bytes — which twice
  // exceeded the 30s test timeout on WebKit on a loaded CI runner, failing
  // all three attempts and turning the build red for a reason that had
  // nothing to do with the page. Neither assertion below needs the image
  // data: axe reads the DOM and the CSSOM (alt text and ARIA are present
  // from the markup, and the stylesheet blocks rendering so it is applied
  // by DOMContentLoaded), and every photo sits in a CSS-sized box via
  // next/image `fill`, so widths do not depend on the bytes arriving.
  // Waiting for the heading confirms the page really rendered rather than
  // just parsed.
  async function openProject(page: import("@playwright/test").Page, slug: string) {
    await page.goto(`/projekte/${slug}`, { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }

  test("has no automatically detectable accessibility violations", async ({ page }) => {
    await openProject(page, "smilegreen");
    const results = await (await axeBuilder(page)).analyze();
    expect(results.violations).toEqual([]);
  });

  // The detail pages had no breakpoint check, and two of them were quietly
  // a few pixels over at 360px: a project lead's email address at this
  // domain runs to ~38 characters with nothing to wrap at. Every active
  // project is checked, not just one, because whether it overflows depends
  // on how long that particular address happens to be.
  test("never introduces a horizontal scrollbar at any breakpoint, for every active project", async ({
    page,
  }) => {
    for (const slug of ["smilegreen", "mealyo", "resoap", "impactwithus"]) {
      await openProject(page, slug);
      for (const width of [360, 768, 1280, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(scrollWidth, `${slug} at width=${width}`).toBeLessThanOrEqual(clientWidth);
      }
    }
  });

  test("renders a 404 for an unknown slug", async ({ page }) => {
    const response = await page.goto("/projekte/does-not-exist");
    expect(response?.status()).toBe(404);
  });
});
