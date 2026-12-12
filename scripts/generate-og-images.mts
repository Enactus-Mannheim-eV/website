// Renders the static Open Graph share cards in public/og/, one per page type
// and language, plus one per project. Run by hand when a title or a project
// changes, commit the PNGs:
//
//   npx tsx scripts/generate-og-images.mts [outputDir]
//
// Text and facts come from the same sources the pages use: the Routes and
// ProjectStatus messages and content/projects.ts. The layout is the site's
// own: ink ground, the full on-dark logo, a gold gate marker (a thin vertical
// gold rule with a mono label) and the headline in Lilita One. Chromium does
// the rendering because it is already installed for the e2e suite and can load
// the repo's Lilita One file directly; there is no next/og involved.

import { chromium } from "@playwright/test";
import { copyFile, mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { projects } from "../src/content/projects";

const root = resolve(import.meta.dirname, "..");
const outDir = resolve(process.argv[2] ?? join(root, "public/og"));

const INK = "#061031";
const GOLD = "#FFC321";
const SITE = "enactus-mannheim.com";
const WIDTH = 1200;
const HEIGHT = 630;

type Locale = "de" | "en";
const LOCALES: Locale[] = ["de", "en"];

const messages = {
  de: JSON.parse(await readFile(join(root, "src/messages/de.json"), "utf8")),
  en: JSON.parse(await readFile(join(root, "src/messages/en.json"), "utf8")),
};

// Every page type that shares the site-wide card today gets its own. The
// homepage keeps the logo-only card (src/app/opengraph-image.png).
const ROUTE_CARDS = [
  "prozess", "projekte", "events", "innolab", "ideathon", "termine",
  "partner", "kontakt", "mitmachen", "jobs", "impressum", "datenschutz",
] as const;

type Card = { file: string; eyebrow: string; headline: string };

function cards(): Card[] {
  const out: Card[] = [];
  for (const locale of LOCALES) {
    const m = messages[locale];
    for (const key of ROUTE_CARDS) {
      out.push({ file: `${key}.${locale}.png`, eyebrow: SITE, headline: m.Routes[key] });
    }
    out.push({
      file: `projekte-archiv.${locale}.png`,
      eyebrow: SITE,
      headline: m.ProjectsArchivePage.title,
    });
    for (const project of projects) {
      out.push({
        file: `projekt-${project.slug}.${locale}.png`,
        eyebrow: `${m.Routes.projekte} · ${m.ProjectStatus[project.status]}`,
        headline: project.name,
      });
    }
  }
  return out;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function html(card: Card, fonts: { lilita: string; logo: string }) {
  // Long project names step down so nothing is clipped at 1200 pixels.
  const size = card.headline.length > 22 ? 96 : card.headline.length > 14 ? 120 : 148;
  return `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: "Lilita One"; src: url("${fonts.lilita}") format("woff2"); }
* { box-sizing: border-box; margin: 0; }
body { width: ${WIDTH}px; height: ${HEIGHT}px; background: ${INK}; color: #fff; position: relative; overflow: hidden; }
.logo { position: absolute; left: 80px; top: 52px; height: 112px; }
.gate { position: absolute; left: 80px; top: 284px; display: flex; gap: 22px; align-items: stretch; }
.rule { width: 4px; background: ${GOLD}; }
.label { font: 500 26px/1 ui-monospace, "Geist Mono", Consolas, monospace; letter-spacing: 0.14em; text-transform: ${card.eyebrow === SITE ? "none" : "uppercase"}; color: #fff; opacity: 0.86; padding: 6px 0; }
h1 { position: absolute; left: 80px; right: 80px; top: 344px; font: 400 ${size}px/1.02 "Lilita One", sans-serif; letter-spacing: -0.01em; }
</style>
<img class="logo" src="${fonts.logo}">
<div class="gate"><div class="rule"></div><div class="label">${esc(card.eyebrow)}</div></div>
<h1>${esc(card.headline)}</h1>`;
}

await mkdir(outDir, { recursive: true });
// Data URIs, not file:// URLs: a page created with setContent has no file
// origin, so Chromium refuses to load local files from it.
const dataUri = async (file: string, mime: string) =>
  `data:${mime};base64,${(await readFile(join(root, file))).toString("base64")}`;
const fonts = {
  lilita: await dataUri("src/fonts/lilita-one/LilitaOne-Regular.woff2", "font/woff2"),
  logo: await dataUri("public/brand/enactus-mannheim-logo-full-on-dark.png", "image/png"),
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });
const all = cards();
for (const card of all) {
  await page.setContent(html(card, fonts));
  await page.evaluate(() => document.fonts.ready);
  const box = await page.evaluate(() => {
    const r = document.querySelector("h1")!.getBoundingClientRect();
    const logo = document.querySelector("img")!.getBoundingClientRect();
    return { bottom: r.bottom, right: r.right, logoRight: logo.right, logoBottom: logo.bottom };
  });
  // Nothing may be cut off: the headline stays inside a 48px safe margin.
  if (box.bottom > HEIGHT - 48 || box.right > WIDTH - 48) {
    throw new Error(`${card.file}: headline overflows the card (${JSON.stringify(box)})`);
  }
  await page.screenshot({ path: join(outDir, card.file), clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT } });
}
await browser.close();
// The homepage keeps the logo-only card. Next adds the app-level file-convention
// image only to pages that set no Open Graph images of their own, and every page
// now does, so the homepage points at a copy of it here.
await copyFile(join(root, "src/app/opengraph-image.png"), join(outDir, "home.png"));
console.log(`${all.length} cards and the homepage card written to ${outDir}`);
