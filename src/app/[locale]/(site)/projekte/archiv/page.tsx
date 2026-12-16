import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { requireLocale, resolveLocale } from "@/i18n/requireLocale";
import { routeMetadata } from "@/lib/pageMetadata";
import { BreadcrumbJsonLd } from "@/components/BreadcrumbJsonLd";
import { ProjectsArchive } from "@/components/sections/ProjectsArchive";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  return routeMetadata("projekteArchiv", "/projekte/archiv", resolveLocale(locale));
}

export default async function ProjectsArchivePage({ params }: PageProps) {
  const locale = await requireLocale(params);
  const t = await getTranslations({ locale, namespace: "ProjectsArchivePage" });

  return (
    <>
      <BreadcrumbJsonLd
        locale={locale}
        trail={[{ routeKey: "projekte" }, { path: "/projekte/archiv", name: t("title") }]}
      />
      <ProjectsArchive />
    </>
  );
}
