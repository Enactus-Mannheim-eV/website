import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { siteUrl } from "@/lib/siteUrl";
import { isProductionDeployment } from "@/lib/productionDeployment";

// /admin is the board's password-gated application list (also carries its
// own noindex metadata, belt-and-braces — see admin/bewerbungen/page.tsx) —
// not public content, kept out of the crawl in both locales, same
// reasoning as sitemap.ts excluding it entirely. /api/ has no crawlable
// pages, just endpoints. /secret is easter egg 7/7 (docs/eastereggs.md) — a
// hidden, unlinked page that also carries its own noindex/nofollow
// metadata, disallowed here on top of that for the same belt-and-braces
// reason.
// /erinnerung-status is the reminder double-opt-in confirm/unsubscribe
// landing page (erinnerung-status/page.tsx) — only ever reached via a
// one-time emailed link, never a page anyone should find through search,
// same belt-and-braces reasoning and also excluded from sitemap.ts.
//
// Only the confirmed production domain, on a real production deployment,
// may be indexed — see productionDeployment.ts. Everything else (a preview
// build, the *.vercel.app alias, local dev, or a production build reached
// through some other host) disallows every path here; proxy.ts backs this
// up with an X-Robots-Tag: noindex header on the actual responses, since a
// disallowed URL that's still linked to elsewhere can otherwise turn up in
// search results without one.
const PRIVATE_PATHS = [
  "/api/",
  "/admin",
  "/en/admin",
  "/secret",
  "/en/secret",
  "/erinnerung-status",
  "/en/erinnerung-status",
];

// Search indexes and fetches made on a visitor's behalf: being found and
// quoted in AI answers is the point of the site, so these stay welcome.
// Names checked against each vendor's own crawler documentation on
// 2026-12-12 (OpenAI developers.openai.com/api/docs/bots, Anthropic
// support.claude.com article 8896518, Perplexity docs.perplexity.ai/guides/bots).
// The two "-User" agents fetch a page because someone asked for it; their
// vendors say robots.txt rules may not bind them, so listing them states the
// intent rather than enforcing it.
export const AI_SEARCH_AND_FETCH_BOTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "PerplexityBot",
  "Perplexity-User",
  "Claude-SearchBot",
  "Claude-User",
] as const;

// Crawls and robots.txt tokens whose purpose is training models. Google-Extended
// and Applebot-Extended are tokens, not crawlers: they only tell Google and
// Apple what already-crawled content may be used for, and blocking them does not
// change Search ranking or inclusion. This is an opt-out of training, decided by
// the person responsible for IT, not a statement about being found.
export const AI_TRAINING_BOTS = [
  "GPTBot",
  "ClaudeBot",
  "Google-Extended",
  "CCBot",
  "Applebot-Extended",
] as const;

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = siteUrl();
  const host = (await headers()).get("host");

  if (!isProductionDeployment(host)) {
    return {
      rules: { userAgent: "*", disallow: "/" },
      sitemap: `${base}/sitemap.xml`,
    };
  }

  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      // A crawler that matches a named group ignores the "*" group entirely,
      // so the private paths have to be repeated here, not inherited.
      { userAgent: [...AI_SEARCH_AND_FETCH_BOTS], allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: [...AI_TRAINING_BOTS], disallow: "/" },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
