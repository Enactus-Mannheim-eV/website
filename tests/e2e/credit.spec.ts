import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const CASES = [
  { path: "/", lead: "Gestaltet und entwickelt von", hint: "externer Link, öffnet in neuem Tab" },
  { path: "/en", lead: "Designed and built by", hint: "external link, opens in a new tab" },
] as const;

test.describe("developer credit in the footer", () => {
  for (const { path, lead, hint } of CASES) {
    test(`shows the credit on ${path}, linked to mkoncz.me in a new tab`, async ({ page }) => {
      await page.goto(path);
      const footer = page.getByRole("contentinfo");
      await expect(footer).toContainText(lead);

      // A regex, not the exact string: a real browser puts a space between
      // the name and the visually hidden hint, jsdom does not.
      const link = footer.getByRole("link", { name: new RegExp(String.raw`^Milan Koncz\s*, ${hint}$`) });
      await expect(link).toHaveAttribute("href", "https://mkoncz.me");
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    });
  }

  test("is reachable by keyboard and shows a visible focus ring", async ({ page, isMobile }) => {
    test.skip(isMobile, "Tab-key traversal is a desktop concern; Safari's Tab skips links by default");
    await page.goto("/");
    const link = page.getByRole("contentinfo").getByRole("link", { name: /^Milan Koncz/ });

    let reached = false;
    for (let presses = 0; presses < 120 && !reached; presses += 1) {
      await page.keyboard.press("Tab");
      reached = await link.evaluate((el) => el === document.activeElement);
    }
    expect(reached).toBe(true);

    const outlineWidth = await link.evaluate((el) => getComputedStyle(el).outlineWidth);
    expect(parseFloat(outlineWidth)).toBeGreaterThan(0);
  });

  test("is recognisable as a link at rest: a visible rule in the text color, not ink on ink", async ({
    page,
  }) => {
    await page.goto("/");
    const link = page.getByRole("contentinfo").getByRole("link", { name: /^Milan Koncz/ });
    const rule = await link.evaluate((el) => {
      const before = getComputedStyle(el, "::before");
      return { background: before.backgroundColor, opacity: before.opacity, text: getComputedStyle(el).color };
    });
    expect(rule.opacity).toBe("1");
    expect(rule.background).not.toBe("rgb(6, 16, 49)");
    expect(rule.background).toBe(rule.text);
  });

  test("has no automatically detectable accessibility violations in the footer", async ({ page }) => {
    await page.goto("/");
    const results = await new AxeBuilder({ page }).include("footer").analyze();
    expect(results.violations).toEqual([]);
  });

  test("fits at 360px: no horizontal scroll, the credit stays on one line inside the viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/");
    const credit = page
      .getByRole("contentinfo")
      .getByRole("link", { name: /^Milan Koncz/ })
      .locator("xpath=ancestor::p[1]");
    await credit.scrollIntoViewIfNeeded();

    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);

    const box = await credit.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(360);
    // One line of the smallest type step (11px, line-height 1.4), not two.
    expect(box!.height).toBeLessThan(24);
  });
});
