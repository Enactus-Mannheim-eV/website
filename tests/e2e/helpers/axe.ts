import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

/**
 * An AxeBuilder for a page whose entrance animations have been switched off.
 *
 * Sections fade in as they scroll into view (Reveal), and axe 4.14 and later
 * computes a text colour from the element's current opacity. Scanned half way
 * through a fade, black text on paper measures as a light grey and fails
 * contrast, on a page that passes the moment the fade ends. Asking for
 * reduced motion makes the content settle instantly, which is the state a
 * contrast check is about, and is the same preference every real visitor who
 * wants no animation already sets. The motion behaviour itself is tested
 * separately, under its own explicit emulation, in home.spec.ts.
 */
export async function axeBuilder(page: Page): Promise<AxeBuilder> {
  await page.emulateMedia({ reducedMotion: "reduce" });
  return new AxeBuilder({ page });
}
