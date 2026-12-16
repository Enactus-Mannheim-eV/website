import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  blendOverBackground,
  contrastRatio,
  passesAA,
  WCAG_AA_NORMAL_TEXT,
} from "@/lib/contrast";
import { calendarColorTokens, colorTokens } from "@/lib/design-tokens";
import { PILLAR_IMAGE_FIT, PILLAR_OVERLAY_OPACITY } from "@/components/sections/Pillars";

/**
 * Reads every `--color-*` custom property out of the @theme block, split
 * into the brand layer and the calendar layer (the `cal-` prefix). The
 * character class includes `-` — the original pattern here only matched
 * `[a-z]+`, which happened to work while every color name was a single
 * word, but would have silently let `--color-cal-innolab` etc. through
 * unmatched (a hyphenated name isn't `[a-z]+`), so the drift check below
 * would never have noticed the calendar layer diverging from
 * design-tokens.ts at all.
 */
function readCssColorTokens(): { tokens: Record<string, string>; calendarTokens: Record<string, string> } {
  const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf-8");
  // Scoped to the @theme block specifically, not the whole file: the 8-bit
  // easter egg (docs/eastereggs.md) redefines these same custom property
  // names again further down, deliberately — that's how its whole CSS
  // layer works (globals.css's own comment on it) — and a file-wide scan
  // would pick up that second, unrelated palette as if it were a drifted
  // brand token.
  const themeMatch = css.match(/@theme\s*\{([\s\S]*?)\n\}/);
  const themeBlock = themeMatch?.[1] ?? "";
  const tokens: Record<string, string> = {};
  const calendarTokens: Record<string, string> = {};
  for (const match of themeBlock.matchAll(/--color-([a-z-]+):\s*(#[0-9a-fA-F]{6});/g)) {
    const [, name, value] = match;
    if (name.startsWith("cal-")) {
      calendarTokens[name] = value;
    } else {
      tokens[name] = value;
    }
  }
  return { tokens, calendarTokens };
}

describe("design tokens: color contrast", () => {
  const { tokens: cssTokens, calendarTokens: cssCalendarTokens } = readCssColorTokens();

  it("keeps src/lib/design-tokens.ts in sync with the @theme colors in globals.css", () => {
    expect(cssTokens).toEqual(colorTokens);
  });

  it("keeps the calendar color layer in sync with globals.css, separately from the brand tokens", () => {
    expect(cssCalendarTokens).toEqual(calendarColorTokens);
  });

  const { ink, gold, paper, sand, oxblood, moss, amber } = cssTokens;

  it("text on gold is ink and passes AA — the one rule with no exceptions", () => {
    const ratio = contrastRatio(ink, gold);
    expect(ratio).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT);
    expect(passesAA(ratio)).toBe(true);
  });

  it("ink body text on paper passes AA", () => {
    expect(passesAA(contrastRatio(ink, paper))).toBe(true);
  });

  it("paper text on ink, for full-bleed dark sections, passes AA", () => {
    expect(passesAA(contrastRatio(paper, ink))).toBe(true);
  });

  it("sand text on ink passes AA", () => {
    expect(passesAA(contrastRatio(sand, ink))).toBe(true);
  });

  it("muted text on paper (ink at 60% opacity, the documented minimum) still passes AA", () => {
    const muted = blendOverBackground(ink, 0.6, paper);
    expect(passesAA(contrastRatio(muted, paper))).toBe(true);
  });

  it("Eyebrow's muted treatment (60% opacity) also passes AA on the ink surface", () => {
    const muted = blendOverBackground(paper, 0.6, ink);
    expect(passesAA(contrastRatio(muted, ink))).toBe(true);
  });

  it("developer credit (DeveloperCredit.tsx): resting 60% tone and full hover tone pass AA on both footers", () => {
    // The public footer paints ink, the admin footer paints paper. The credit
    // is the smallest text on the site, so it gets no large-text allowance.
    const restingOnInk = blendOverBackground(paper, 0.6, ink);
    const restingOnPaper = blendOverBackground(ink, 0.6, paper);
    expect(passesAA(contrastRatio(restingOnInk, ink))).toBe(true);
    expect(passesAA(contrastRatio(restingOnPaper, paper))).toBe(true);
    expect(passesAA(contrastRatio(paper, ink))).toBe(true);
    expect(passesAA(contrastRatio(ink, paper))).toBe(true);
  });

  it("Badge cancelled — oxblood text on paper — passes AA", () => {
    expect(passesAA(contrastRatio(oxblood, paper))).toBe(true);
  });

  it("Badge active — paper text on a moss (green) fill — passes AA", () => {
    expect(passesAA(contrastRatio(paper, moss))).toBe(true);
  });

  // ProjectsActive.tsx overrides Badge's default active fill to bg-moss/35
  // on its ink-surfaced cards (corner-glow's dark section) — the
  // fully saturated bg-moss fill read as a clashing, unrelated color note
  // there. Composited over the card's own solid --color-ink background
  // (not the gradient — the card is opaque), same math as any other
  // opacity-blended pair in this file.
  it("Badge active on ProjectsActive's ink cards — paper text on moss/35 tinted onto ink — passes AA with real margin", () => {
    const tinted = blendOverBackground(moss, 0.35, ink);
    const ratio = contrastRatio(paper, tinted);
    expect(passesAA(ratio)).toBe(true);
    expect(ratio).toBeGreaterThan(WCAG_AA_NORMAL_TEXT + 5);
  });

  it("Badge paused — amber (yellow) text on paper — passes AA", () => {
    expect(passesAA(contrastRatio(amber, paper))).toBe(true);
  });

  it("a saturated, un-muted yellow fails AA on paper — this is why paused uses amber, not a bright yellow", () => {
    expect(passesAA(contrastRatio("#ffeb3b", paper))).toBe(false);
  });

  // .corner-glow (globals.css) — the radial gold-over-ink glow on
  // /ideathon's hero, /events' Journeys section and /projekte's
  // active-projects section. It has no stop curve to sweep: it's a
  // translucent color composited once, at its one worst-case
  // (highest-alpha) point, over the section's own solid ink background —
  // see the utility's own comment in globals.css for why that single peak
  // is the only point that needs checking.
  describe(".corner-glow: a translucent gold glow over solid ink, peak alpha checked directly", () => {
    const css = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf-8");
    const declaration = css.match(/@utility corner-glow \{[\s\S]*?\n\}/)?.[0] ?? "";

    it("declares three radial layers at the documented alpha values, no color-mix()", () => {
      expect(declaration).toContain("radial-gradient(120% 90% at 80% 0%, rgba(255, 195, 33, 0.38)");
      expect(declaration).toContain("radial-gradient(circle at 20% 80%, rgba(255, 255, 255, 0.06)");
      expect(declaration).toContain("radial-gradient(circle at 90% 30%, rgba(255, 195, 33, 0.18)");
      expect(declaration).not.toContain("color-mix");
    });

    it("paper text clears 4.5:1 against the primary glow's exact peak, composited over --color-ink", () => {
      const peak = blendOverBackground(gold, 0.38, ink);
      const ratio = contrastRatio(paper, peak);
      expect(passesAA(ratio)).toBe(true);
      expect(ratio).toBeGreaterThan(WCAG_AA_NORMAL_TEXT + 2);
    });

    it("paper text clears 4.5:1 against the two accent glows' peaks too", () => {
      const whiteFleckPeak = blendOverBackground("#ffffff", 0.06, ink);
      const goldFleckPeak = blendOverBackground(gold, 0.18, ink);
      expect(passesAA(contrastRatio(paper, whiteFleckPeak))).toBe(true);
      expect(passesAA(contrastRatio(paper, goldFleckPeak))).toBe(true);
    });

    // Full-opacity text clears the peak with real margin (previous test),
    // but muted/Eyebrow-weight text (60% opacity) does not, so it has to
    // stay out of the small radial peak. Every current Eyebrow on a
    // .corner-glow section (IdeathonHero.tsx's own eyebrow and its
    // countdown/stats labels, JourneysSection.tsx's, ProjectsActive.tsx's
    // section label, whose real pixels tests/e2e/projekte.spec.ts measures)
    // renders top-left, centered, or well below the
    // glow's small upper-right extent, never inside it — a future
    // placement has to keep that true rather than assume this glow is safe
    // for muted text the way the flat ink base elsewhere on the section is.
    it("documents that muted (60%-opacity) text does NOT clear 4.5:1 at the peak — so no consumer may place one there", () => {
      const peak = blendOverBackground(gold, 0.38, ink);
      const muted = blendOverBackground(paper, 0.6, peak);
      expect(passesAA(contrastRatio(muted, peak))).toBe(false);
    });
  });

  // Easter egg 3/7 (docs/eastereggs.md): html[data-eight-bit="active"]'s
  // second color palette (globals.css). Read directly from the CSS file
  // rather than hand-copied here, so an edit to one can't silently drift
  // from the other — the same reasoning readCssColorTokens() above exists
  // for the brand palette.
  describe("8-bit mode palette (html[data-eight-bit])", () => {
    const eightBitCss = readFileSync(resolve(process.cwd(), "src/app/globals.css"), "utf-8");
    const eightBitBlockMatch = eightBitCss.match(
      /html\[data-eight-bit="exiting"\],\s*html\[data-eight-bit="active"\] \{([\s\S]*?)\n {2}\}/,
    );
    const eightBitBlock = eightBitBlockMatch?.[1] ?? "";
    const eightBit: Record<string, string> = {};
    for (const match of eightBitBlock.matchAll(/--color-([a-z]+):\s*(#[0-9a-fA-F]{6});/g)) {
      const [, name, value] = match;
      eightBit[name] = value;
    }

    it("is actually found in globals.css (a sanity check on the regex above, not the palette itself)", () => {
      expect(Object.keys(eightBit).sort()).toEqual(
        ["amber", "gold", "ink", "moss", "oxblood", "paper", "sand"].sort(),
      );
    });

    it("keeps every pair the brand palette relies on at 4.5:1 or better", () => {
      const pairs: Array<[string, string, string]> = [
        ["ink text on gold (Badge spinoff, Button primary, hero rotating term)", eightBit.ink, eightBit.gold],
        ["ink body text on paper", eightBit.ink, eightBit.paper],
        ["paper text on ink (dark sections, footer, Badge active fill)", eightBit.paper, eightBit.ink],
        ["sand text on ink", eightBit.sand, eightBit.ink],
        ["paper text on moss (Badge active fill)", eightBit.paper, eightBit.moss],
        ["amber text on paper (Badge paused)", eightBit.amber, eightBit.paper],
        ["oxblood text on paper (Badge cancelled)", eightBit.oxblood, eightBit.paper],
      ];
      for (const [, fg, bg] of pairs) {
        expect(passesAA(contrastRatio(fg, bg))).toBe(true);
      }
    });

    it("keeps muted (60%-opacity) text readable on both surfaces", () => {
      const mutedOnPaper = blendOverBackground(eightBit.ink, 0.6, eightBit.paper);
      const mutedOnInk = blendOverBackground(eightBit.paper, 0.6, eightBit.ink);
      expect(passesAA(contrastRatio(mutedOnPaper, eightBit.paper))).toBe(true);
      expect(passesAA(contrastRatio(mutedOnInk, eightBit.ink))).toBe(true);
    });
  });

  it("sand on paper fails AA — this combination must never ship", () => {
    expect(passesAA(contrastRatio(sand, paper))).toBe(false);
  });

  it("gold text on paper fails AA — gold is never a text color", () => {
    expect(passesAA(contrastRatio(gold, paper))).toBe(false);
  });

  it("paper text over a pillar's photo overlay still passes AA, even against a worst-case near-white photo", () => {
    // "#ffffff" stands in for the brightest patch any pillar photo could
    // ever show behind the text — the actual photos (an SDG-wheel graphic,
    // a project photo, a stage photo) are all darker than pure white
    // somewhere, so this is deliberately harder than the real case, not a
    // realistic average.
    const worstCaseBackground = blendOverBackground(ink, PILLAR_OVERLAY_OPACITY, "#ffffff");
    expect(passesAA(contrastRatio(paper, worstCaseBackground))).toBe(true);
  });

  it("DetailText's muted paper (60% opacity) over a pillar's photo overlay also passes AA against worst-case white", () => {
    // The gap the full-opacity check above doesn't cover: DetailText
    // (components/ui/DetailText.tsx) renders its supporting sentence at
    // opacity-60, not full opacity — a scrim strong enough for the title
    // isn't automatically strong enough for that dimmer text too. This is
    // the exact check that caught PILLAR_OVERLAY_OPACITY at 0.75 (3.97:1,
    // failing) before it was raised to 0.85.
    const worstCaseBackground = blendOverBackground(ink, PILLAR_OVERLAY_OPACITY, "#ffffff");
    const mutedText = blendOverBackground(paper, 0.6, worstCaseBackground);
    expect(passesAA(contrastRatio(mutedText, worstCaseBackground))).toBe(true);
  });

  it("the ESG pillar's SDG wheel is the case the worst-case-white checks above are actually for", () => {
    // The two checks above use "#ffffff" as a stand-in for the brightest any
    // pillar photo could show — this test names why that stand-in isn't
    // theoretical for `esg` specifically. Its image is object-contain (see
    // PILLAR_IMAGE_FIT in Pillars.tsx), chosen precisely so the whole wheel
    // — including its white background, not just an arbitrarily cropped arc
    // of it — sits behind the scrim. So for this one pillar, worst-case-white
    // isn't a hypothetical upper bound; it's close to the real photo.
    expect(PILLAR_IMAGE_FIT.esg).toBe("contain");
    const worstCaseBackground = blendOverBackground(ink, PILLAR_OVERLAY_OPACITY, "#ffffff");
    expect(passesAA(contrastRatio(paper, worstCaseBackground))).toBe(true);
  });
});

describe("calendar category colors", () => {
  const { tokens: cssTokens, calendarTokens: cssCalendarTokens } = readCssColorTokens();
  const { ink, gold, paper, oxblood } = cssTokens;
  const {
    "cal-innolab": calInnolab,
    "cal-projekte": calProjekte,
    "cal-journeys": calJourneys,
    "cal-wettkaempfe": calWettkaempfe,
    "cal-socials": calSocials,
    "cal-workshops": calWorkshops,
    "cal-bewerbung": calBewerbung,
  } = cssCalendarTokens;

  it("reuses the existing gold and oxblood tokens rather than defining new duplicate colors", () => {
    // wettkaempfe is the signature gold, bewerbung is oxblood — the palette
    // was chosen to reuse both rather than invent two near-duplicate hues,
    // and this keeps that intentional whether or not it stays visible from
    // the hex values alone.
    expect(calWettkaempfe).toBe(gold);
    expect(calBewerbung).toBe(oxblood);
  });

  it("the six outline categories pass AA as text on paper", () => {
    for (const color of [calInnolab, calProjekte, calJourneys, calSocials, calWorkshops, calBewerbung]) {
      expect(passesAA(contrastRatio(color, paper))).toBe(true);
    }
  });

  it("wettkaempfe (gold) fails AA as text on paper — it is the one filled category, never an outline", () => {
    expect(passesAA(contrastRatio(calWettkaempfe, paper))).toBe(false);
  });

  it("ink on the wettkaempfe fill passes AA — the only category with a filled background", () => {
    expect(passesAA(contrastRatio(ink, calWettkaempfe))).toBe(true);
  });

  // A past wettkaempfe row keeps its gold fill (it's the one category that
  // can't be dimmed by dropping the fill, see the outline-categories case
  // below) and mutes its title/meta text instead. ink/60 is this project's
  // documented minimum for muted text — but that figure was measured
  // against paper, not against a fill this bright, and doesn't transfer:
  // measured here at 4.30:1, below the 4.5:1 floor. ink/70 is the value
  // actually used, measured at 5.78:1.
  it("ink at 60% opacity fails AA on the wettkaempfe fill — muted text needs a different value there", () => {
    const muted = blendOverBackground(ink, 0.6, calWettkaempfe);
    expect(passesAA(contrastRatio(muted, calWettkaempfe))).toBe(false);
  });

  it("ink at 70% opacity passes AA on the wettkaempfe fill — the value a past wettkaempfe row actually uses", () => {
    const muted = blendOverBackground(ink, 0.7, calWettkaempfe);
    expect(passesAA(contrastRatio(muted, calWettkaempfe))).toBe(true);
  });
});
