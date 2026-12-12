import { org } from "@/content/org";
import { localizedPath } from "./localizedPath";

type Locale = "de" | "en";

export type BreadcrumbCrumb = { path: string; name: string };

// A stable identifier other nodes can reference, so the WebSite below names
// the same organization the homepage already declares instead of a second one.
export function organizationId(base: string): string {
  return `${base}/#organization`;
}

export function websiteId(base: string): string {
  return `${base}/#website`;
}

/**
 * schema.org WebSite for the homepage of one locale. Every value is a fact
 * the site already shows: the short name from content/org.ts, the locale it
 * is rendered in, and the organization behind it. No SearchAction: the site
 * has no search, and declaring one would promise an endpoint that is not there.
 */
export function websiteJsonLd(base: string, locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": websiteId(base),
    url: `${base}${localizedPath("/", locale)}`,
    name: org.shortName,
    alternateName: org.legalName,
    inLanguage: locale,
    publisher: { "@id": organizationId(base) },
  };
}

/**
 * schema.org BreadcrumbList. `trail` is everything below the homepage, in
 * order, with the current page last; the homepage is prepended here so no
 * caller has to remember it. Google needs at least two items, a position, a
 * name and a URL on every item but the last, which the page itself supplies.
 */
export function breadcrumbJsonLd(base: string, locale: Locale, homeName: string, trail: BreadcrumbCrumb[]) {
  const crumbs: BreadcrumbCrumb[] = [{ path: "/", name: homeName }, ...trail];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      ...(index < crumbs.length - 1 ? { item: `${base}${localizedPath(crumb.path, locale)}` } : {}),
    })),
  };
}
