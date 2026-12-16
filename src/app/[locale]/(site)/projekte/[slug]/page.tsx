import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { requireLocale, resolveLocale } from "@/i18n/requireLocale";
import { buildPageMetadata } from "@/lib/seo";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { ProjectDetailPage } from "@/components/sections/ProjectDetailPage";
import { projects } from "@/content/projects";

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

// Only the slugs in content/projects.ts exist. Without this, every guessed
// /projekte/<anything> is rendered once and its 404 is written into the full
// route cache, so a scanner can create as many cache writes as it has paths
// (the same ISR-quota failure docs/engineering.md's Caching section describes
// for the catch-all routes). With it, Next answers 404 without rendering.
export const dynamicParams = false;

// One entry per project, across both locales — the [locale] segment's own
// generateStaticParams (src/app/[locale]/layout.tsx) supplies the locale
// half, Next.js crosses the two automatically.
export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

function findProject(slug: string) {
  return projects.find((project) => project.slug === slug) ?? null;
}

// project.slug is a validated string, not a literal union — same cast
// pattern as ProjectDetailContent.tsx's ProjectCopyKey.
type ProjectCopyKey = Parameters<Awaited<ReturnType<typeof getTranslations<"Projects">>>>[0];

// The placeholder sentinel content/projects.ts's oneLiner falls back to for
// an archive project with no real teaser yet (messages/{locale}.json) —
// checked so a meta description never leaks "ANREISSER_FEHLT" into a
// search snippet or share card; the visible page still shows it through
// PlaceholderMark, same as everywhere else that convention applies.
const ONE_LINER_PLACEHOLDER: Record<"de" | "en", string> = {
  de: "ANREISSER_FEHLT",
  en: "TEASER_MISSING",
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = resolveLocale(rawLocale);
  const project = findProject(slug);
  if (!project) return {};

  const t = await getTranslations({ locale, namespace: "Projects" });
  const tSeo = await getTranslations({ locale, namespace: "Seo" });
  const oneLiner = t(`${project.slug}.oneLiner` as ProjectCopyKey);
  // Without a real teaser the description states the one fact every project
  // has, its status, instead of one sentence shared by all of them.
  const description =
    oneLiner === ONE_LINER_PLACEHOLDER[locale]
      ? tSeo(`projectArchived.${project.status}`, { name: project.name })
      : oneLiner;

  return buildPageMetadata({
    // The concrete slug, not the "/projekte/[slug]" template string —
    // localizedPath only translates the locale prefix, it doesn't resolve
    // dynamic segments, so passing the template through would put a
    // literal "[slug]" in the canonical URL.
    path: `/projekte/${project.slug}`,
    locale,
    title: tSeo("titles.project", { name: project.name }),
    description,
  });
}

// Stays lean on purpose (see ASSETS-TODO.md / the /projekte brief): every
// project's actual page is ProjectDetailPage.tsx, a Layout-Component shared
// with the archive grid's link targets, so a new content/projects.ts entry
// never needs a new route file.
export default async function ProjectPage({ params }: PageProps) {
  const { slug } = await params;
  const locale = await requireLocale(params);

  const project = findProject(slug);
  if (!project) notFound();

  return (
    <>
      <BreadcrumbJsonLd
        locale={locale}
        trail={[{ routeKey: "projekte" }, { path: `/projekte/${project.slug}`, name: project.name }]}
      />
      <ProjectDetailPage project={project} />
    </>
  );
}
