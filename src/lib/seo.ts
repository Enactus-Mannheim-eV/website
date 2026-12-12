import type { Metadata } from "next";
import { siteUrl } from "./siteUrl";
import { localizedPath } from "./localizedPath";

// Deliberately its own union, not an import of lib/db.ts's Locale — a page's
// metadata function has no business depending on the database module just
// for a type, same reasoning localizedPath.ts already applies.
type Locale = "de" | "en";

/**
 * Canonical + reciprocal hreflang alternates for one page's Metadata
 * export. Every public page spreads this into its generateMetadata return
 * value alongside its own title/description — the one place this logic
 * lives, so a route can never end up with a canonical that doesn't match
 * the locale it actually renders, or an hreflang pair missing one
 * direction. `path` is the *unlocalized* pathname (routing.ts's own key
 * shape, e.g. "/prozess", "/projekte/[slug]" resolved by the caller first) —
 * the same string localizedPath.ts and sitemap.ts already key off.
 */
export function pageAlternates(path: string, locale: Locale): Metadata["alternates"] {
  const base = siteUrl();
  const urlFor = (l: Locale) => `${base}${localizedPath(path, l)}`;
  return {
    canonical: urlFor(locale),
    languages: {
      de: urlFor("de"),
      en: urlFor("en"),
      // Search engines fall back to this when a visitor's language doesn't
      // match either alternate — German, the site's default locale
      // (routing.ts), is the right fallback rather than guessing.
      "x-default": urlFor("de"),
    },
  };
}

const SITE_NAME = "Enactus Mannheim";
const OG_LOCALE = { de: "de_DE", en: "en_US" } as const;
const OG_SIZE = { width: 1200, height: 630 } as const;

/**
 * The static share card for a page (public/og, scripts/generate-og-images.mts).
 * The homepage's is the one logo-only card in both languages. Keyed off the
 * unlocalized path, like everything else in this file, so a new route needs
 * exactly one new card and tests/unit/lib/seo.test.ts fails until it has one.
 */
export function ogCardPath(path: string, locale: Locale): string {
  if (path === "/") return "/og/home.png";
  if (path === "/projekte/archiv") return `/og/projekte-archiv.${locale}.png`;
  const project = /^\/projekte\/([a-z0-9-]+)$/.exec(path);
  if (project) return `/og/projekt-${project[1]}.${locale}.png`;
  return `/og/${path.slice(1)}.${locale}.png`;
}

/**
 * Everything a public page's Metadata carries that depends on where it
 * lives: an exact title (the layout's template is bypassed, each title
 * already ends in the site name), the description, canonical and hreflang,
 * and Open Graph and Twitter fields that always agree with them.
 */
export function buildPageMetadata(input: {
  path: string;
  locale: Locale;
  title: string;
  description: string;
}): Metadata {
  const { path, locale, title, description } = input;
  const alternates = pageAlternates(path, locale);
  const card = ogCardPath(path, locale);
  const images = [{ url: card, ...OG_SIZE, alt: title }];
  return {
    title: { absolute: title },
    description,
    alternates,
    openGraph: {
      type: "website",
      url: alternates?.canonical as string,
      siteName: SITE_NAME,
      locale: OG_LOCALE[locale],
      alternateLocale: [OG_LOCALE[locale === "de" ? "en" : "de"]],
      title,
      description,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: images.map((image) => image.url),
    },
  };
}
