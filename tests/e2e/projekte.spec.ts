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

  // The section's only text that sits directly on .corner-glow rather than
  // on an opaque card is this muted label. The glow is strongest at the top
  // right and the label is top left, so this is a measurement, not an
  // assumption: hide the label, screenshot its box, take the lightest pixel
  // and check the label's real colour (paper at its own opacity) against it.
  test("keeps the section label readable against the glow behind it, at every breakpoint", async ({
    page,
  }) => {
    await page.goto("/projekte");
    const label = page.getByText("Aktuelle Projekte", { exact: true });
    for (const width of [360, 768, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await label.scrollIntoViewIfNeeded();
      const style = await label.evaluate((el) => {
        const cs = getComputedStyle(el);
        return { color: cs.color, opacity: Number(cs.opacity) };
      });
      await label.evaluate((el) => (el.style.visibility = "hidden"));
      const shot = await page.screenshot({ clip: (await label.boundingBox())! });
      await label.evaluate((el) => (el.style.visibility = ""));

      const ratio = await page.evaluate(
        async ({ b64, color, opacity }) => {
          const image = new Image();
          image.src = `data:image/png;base64,${b64}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const ctx = canvas.getContext("2d")!;
          ctx.drawImage(image, 0, 0);
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          let lightest = [0, 0, 0];
          let lightestSum = -1;
          for (let i = 0; i < data.length; i += 4) {
            const sum = data[i] + data[i + 1] + data[i + 2];
            if (sum > lightestSum) {
              lightestSum = sum;
              lightest = [data[i], data[i + 1], data[i + 2]];
            }
          }
          const channel = (v: number) => {
            const c = v / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          };
          const luminance = ([r, g, b]: number[]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
          const text = (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
          const blended = text.map((v, i) => v * opacity + lightest[i] * (1 - opacity));
          const [hi, lo] = [luminance(blended), luminance(lightest)].sort((a, b) => b - a);
          return (hi + 0.05) / (lo + 0.05);
        },
        { b64: shot.toString("base64"), ...style },
      );
      expect(ratio, `label contrast at ${width}px`).toBeGreaterThanOrEqual(4.5);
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
