import type { Metadata } from "next";
import { requireLocale, resolveLocale } from "@/i18n/requireLocale";
import { routeMetadata } from "@/lib/pageMetadata";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { ProjectsIntro } from "@/components/sections/ProjectsIntro";
import { ProjectsActive } from "@/components/sections/ProjectsActive";
import { ProjectsStars } from "@/components/sections/ProjectsStars";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  return routeMetadata("projekte", "/projekte", resolveLocale(locale));
}

export default async function ProjectsPage({ params }: PageProps) {
  const locale = await requireLocale(params);

  return (
    <>
      <BreadcrumbJsonLd locale={locale} trail={[{ routeKey: "projekte" }]} />
      <ProjectsIntro />
      <ProjectsActive />
      <ProjectsStars />
    </>
  );
}
