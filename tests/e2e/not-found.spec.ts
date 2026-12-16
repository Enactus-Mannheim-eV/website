import { axeBuilder } from "./helpers/axe";
import { expect, test } from "@playwright/test";

// Easter egg 5/7 (docs/eastereggs.md) — the 404 page reads as a small
// InnoLab building site, but stays a real 404 with real, reachable links.
//
// An unmatched route resolves through Next's client-side error-boundary
// shell (id="__next_error__") before swapping in this route's real
// not-found.tsx content — unlike a normal SSR'd page, so every test here
// waits for the real heading first rather than asserting immediately after
// goto(), the same race a bare AxeBuilder.analyze() right after navigation
// would otherwise lose.
test.describe("404 page", () => {
  test("still answers with a real 404 status code", async ({ request, baseURL }) => {
    const response = await request.get(`${baseURL}/this-page-does-not-exist`);
    expect(response.status()).toBe(404);
  });

  test("answers 404 for a project slug that does not exist, in both languages", async ({ request, baseURL }) => {
    expect((await request.get(`${baseURL}/projekte/no-such-project`)).status()).toBe(404);
    expect((await request.get(`${baseURL}/en/projekte/no-such-project`)).status()).toBe(404);
  });

  test("shows the InnoLab construction heading and a working way back home", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");
    await expect(
      page.getByRole("heading", { name: "Diese Seite wird gerade noch im InnoLab entwickelt." }),
    ).toBeVisible();
    // Scoped to <main>: "Zur Startseite" is also the header logo's
    // accessible name, present on every page.
    await page.getByRole("main").getByRole("link", { name: "Zur Startseite" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("also links every main section, not just the homepage", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
    // Scoped to <main>: "Projekte"/"Kontakt" are also header nav items.
    await expect(main.getByRole("link", { name: "Projekte" })).toBeVisible();
    await expect(main.getByRole("link", { name: "Kontakt" })).toBeVisible();
  });

  test("renders a real English translation", async ({ page }) => {
    await page.goto("/en/this-page-does-not-exist");
    await expect(
      page.getByRole("heading", { name: "This page is still under construction in the InnoLab." }),
    ).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: "Go to homepage" })).toBeVisible();
  });

  // "404" is said once, as the big number; the heading is the sentence.
  test("says 404 once and never repeats it in the heading, in both languages", async ({ page }) => {
    for (const path of ["/this-page-does-not-exist", "/en/this-page-does-not-exist"]) {
      await page.goto(path);
      const main = page.getByRole("main");
      const heading = main.getByRole("heading", { level: 1 });
      await expect(heading).toBeVisible();
      await expect(heading).not.toContainText("404");
      await expect(main.getByText("404", { exact: true })).toHaveCount(1);
    }
  });

  // The construction scene is a block in the flow below the links, standing
  // on the hazard tape. These are geometry checks on decoration with no role
  // or label to query by, so they use the one stable hook it has: the
  // aria-hidden layers that contain the SDG icons and the tape itself.
  test.describe("construction scene", () => {
    for (const width of [360, 768, 1280, 1920]) {
      test(`stands on the tape and stays clear of the text and links at ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/this-page-does-not-exist");
        const main = page.getByRole("main");
        await expect(main.getByRole("heading", { level: 1 })).toBeVisible();

        const scene = main.locator("[aria-hidden='true']:has(img)").first();
        const tape = main.locator(".hazard-stripes");
        const sceneBox = (await scene.boundingBox())!;
        const tapeBox = (await tape.boundingBox())!;
        expect(sceneBox).not.toBeNull();

        // The floor: the scene's bottom edge is the tape's top edge.
        expect(Math.abs(sceneBox.y + sceneBox.height - tapeBox.y), "scene sits on the tape").toBeLessThanOrEqual(1);
        expect(sceneBox.x).toBeGreaterThanOrEqual(0);
        expect(sceneBox.x + sceneBox.width).toBeLessThanOrEqual(width);

        // Nothing readable or clickable overlaps it.
        const readable = main.locator("h1, p:not([aria-hidden]), a");
        const count = await readable.count();
        for (let i = 0; i < count; i++) {
          const box = await readable.nth(i).boundingBox();
          if (!box) continue;
          const overlaps =
            box.x < sceneBox.x + sceneBox.width &&
            box.x + box.width > sceneBox.x &&
            box.y < sceneBox.y + sceneBox.height &&
            box.y + box.height > sceneBox.y;
          expect(overlaps, `element ${i} overlaps the scene`).toBe(false);
        }
      });
    }

    test("the hanging load sways, and stands completely still under reduced motion", async ({ browser, baseURL }) => {
      const sway = async (reducedMotion: "reduce" | "no-preference") => {
        const context = await browser.newContext({ reducedMotion, viewport: { width: 1280, height: 900 } });
        const page = await context.newPage();
        await page.goto(`${baseURL}/this-page-does-not-exist`);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const load = page.locator("main .origin-top").first();
        await page.waitForTimeout(400);
        const result = await load.evaluate((el) => ({
          animations: el.getAnimations().filter((a) => a.playState === "running").length,
          transform: getComputedStyle(el).transform,
        }));
        await context.close();
        return result;
      };

      const moving = await sway("no-preference");
      expect(moving.animations, "a running sway animation").toBeGreaterThan(0);
      expect(moving.transform).not.toBe("none");

      const still = await sway("reduce");
      expect(still.animations, "no running animation").toBe(0);
      expect(still.transform).toBe("none");
    });
  });

  test("has no automatically detectable accessibility violations", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const results = await (await axeBuilder(page)).analyze();
    expect(results.violations).toEqual([]);
  });

  test("never introduces a horizontal scrollbar at any of the standard breakpoints", async ({ page }) => {
    await page.goto("/this-page-does-not-exist");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const width of [360, 768, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth, `width=${width}`).toBeLessThanOrEqual(clientWidth);
    }
  });
});
