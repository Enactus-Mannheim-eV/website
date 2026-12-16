import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buildPageMetadata } from "./seo";

// The Seo message keys that have both a description (`Seo.<key>`) and a
// title (`Seo.titles.<key>`).
export type SeoPageKey =
  | "home"
  | "prozess"
  | "projekte"
  | "projekteArchiv"
  | "events"
  | "innolab"
  | "ideathon"
  | "termine"
  | "partner"
  | "kontakt"
  | "mitmachen"
  | "jobs"
  | "impressum"
  | "datenschutz";

/**
 * generateMetadata for a page whose copy lives under the Seo messages. Every
 * such page is the same four lines apart from its key and path, so they all
 * come through here and cannot drift apart.
 */
export async function routeMetadata(key: SeoPageKey, path: string, locale: "de" | "en"): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Seo" });
  return buildPageMetadata({ path, locale, title: t(`titles.${key}`), description: t(key) });
}
